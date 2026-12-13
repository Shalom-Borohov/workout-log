import { useEffect, useRef } from 'react'
import { type AddTarget, useItemEditorFlow } from '../../components/itemEditor/useItemEditorFlow'
import { useConfirmDelete } from '../../hooks/useConfirmDelete'
import { LIVE_COPY } from './copy'
import { NO_HISTORY, type PreviousExerciseLookup } from '../../domain/progress'
import type { Change } from '../../domain/routineEdit'
import type { RoutineExercise, RoutineItem, Workout, WorkoutExercise, WorkoutItem } from '../../domain/types'
import { hasTickedSet } from '../../domain/workoutEdits'
import {
  addItems,
  asRoutineItem,
  canRemoveItem,
  insertItemsAfter,
  insertItemsBefore,
  locateItem,
  removeItem,
} from '../../domain/workoutStructure'
import { editInWorkout, kindSwitch, replaceInWorkout, undoSplit } from '../../domain/workoutReplace'

export type WorkoutEdit = (edit: (current: Workout) => Workout) => void

interface PendingSplit {
  donePartId: string
  original: WorkoutItem
  switched: WorkoutExercise
}

const switchesBack = ({ switched }: PendingSplit, edited: RoutineItem) =>
  edited.exercises.some(({ name, target }) => name === switched.name && target.kind === switched.target.kind)

export function useOverviewEditor(workout: Workout, previous: PreviousExerciseLookup | undefined, onEdit: WorkoutEdit) {
  const confirmDelete = useConfirmDelete()
  const pendingSplit = useRef<PendingSplit | null>(null)
  const previousExercises = previous ?? NO_HISTORY

  function insert(target: AddTarget<number>, items: RoutineItem[]) {
    onEdit((current) =>
      'section' in target
        ? addItems(current, target.section, items, previousExercises)
        : 'before' in target
          ? insertItemsBefore(current, target.before, items, previousExercises)
          : insertItemsAfter(current, target.after, items, previousExercises),
    )
  }

  const flow = useItemEditorFlow<number>(insert, change, replace)

  useEffect(() => {
    pendingSplit.current = null
  }, [flow.editingId])

  const located = flow.editingId === null ? undefined : locateItem(workout, flow.editingId)

  const editing = located && {
    item: asRoutineItem(located.item, located.sectionSets),
    sectionSets: located.sectionSets,
  }

  function change(id: string, edit: Change<RoutineItem>) {
    onEdit((current) => {
      const located = locateItem(current, id)
      if (!located) {
        return current
      }
      const edited = edit(asRoutineItem(located.item, located.sectionSets))
      const pending = pendingSplit.current
      if (pending?.original.id === id && locateItem(current, pending.donePartId) && switchesBack(pending, edited)) {
        return undoSplit(current, pending.donePartId, pending.original)
      }
      const donePartId = crypto.randomUUID()
      const split = kindSwitch(current, located.item, edited)
      if (split) {
        pendingSplit.current = { donePartId, original: located.item, switched: split.replaced }
      }

      return editInWorkout(current, id, () => edited, previousExercises, donePartId)
    })
  }

  function replace(id: string, exerciseIndex: number, exercise: RoutineExercise) {
    const donePartId = crypto.randomUUID()

    onEdit((current) => replaceInWorkout(current, id, exerciseIndex, exercise, previousExercises, donePartId))
  }

  function removeNow(id: string) {
    flow.close()
    onEdit((current) => {
      const target = locateItem(current, id)

      return target ? removeItem(current, target.ref) : current
    })
  }

  function remove(id: string) {
    const target = locateItem(workout, id)

    if (!target || !canRemoveItem(workout) || !hasTickedSet(target.item)) {
      removeNow(id)

      return
    }
    confirmDelete({
      header: LIVE_COPY.removeExerciseQuestion,
      message: LIVE_COPY.removeExerciseMessage,
      onConfirm: () => removeNow(id),
    })
  }

  return { flow, editing, change, remove }
}

export type OverviewEditor = ReturnType<typeof useOverviewEditor>
