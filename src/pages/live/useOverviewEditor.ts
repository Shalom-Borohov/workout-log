import { useEffect, useRef } from 'react'
import { type AddTarget, useItemEditorFlow } from '../../components/itemEditor/useItemEditorFlow'
import { useConfirmDelete } from '../../hooks/useConfirmDelete'
import { LIVE_COPY } from './copy'
import { NO_HISTORY, type PreviousExerciseLookup } from '../../domain/progress'
import type { Change } from '../../domain/routineEdit'
import type { RoutineExercise, RoutineItem, Workout, WorkoutItem } from '../../domain/types'
import { hasOpen, hasTickedSet } from '../../domain/workoutEdits'
import {
  addItems,
  asRoutineItem,
  canRemoveItem,
  insertItemsAfter,
  insertItemsBefore,
  locateItem,
  removeItem,
} from '../../domain/workoutStructure'
import { editInWorkout, type KindSplit, replaceInWorkout, restoreReplaced } from '../../domain/workoutReplace'

export type WorkoutEdit = (edit: (current: Workout) => Workout) => void

type LastReplace = {
  original: WorkoutItem
  replacement: WorkoutItem
  donePart: WorkoutItem | undefined
  donePartId: string
  exerciseIndex: number
}

export function useOverviewEditor(workout: Workout, previous: PreviousExerciseLookup | undefined, onEdit: WorkoutEdit) {
  const confirmDelete = useConfirmDelete()
  const pendingSplit = useRef<KindSplit | undefined>(undefined)
  const lastReplace = useRef<LastReplace | undefined>(undefined)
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
    pendingSplit.current = undefined
  }, [flow.editingId])

  const located = flow.editingId === null ? undefined : locateItem(workout, flow.editingId)

  const editing = located && {
    item: asRoutineItem(located.item, located.sectionSets),
    sectionSets: located.sectionSets,
  }

  function change(id: string, edit: Change<RoutineItem>) {
    onEdit((current) => {
      const { workout: edited, split } = editInWorkout(current, id, edit, previousExercises, crypto.randomUUID(), pendingSplit.current)
      pendingSplit.current = split

      return edited
    })
  }

  function replace(id: string, exerciseIndex: number, exercise: RoutineExercise) {
    const donePartId = crypto.randomUUID()

    onEdit((current) => {
      const next = replaceInWorkout(current, id, exerciseIndex, exercise, previousExercises, donePartId)
      const before = locateItem(current, id)
      const after = locateItem(next, id)
      const donePart = locateItem(next, donePartId)?.item

      if (before && after) {
        const replacedAt = donePart ? before.item.exercises.slice(0, exerciseIndex).filter(hasOpen).length : exerciseIndex
        lastReplace.current = { original: before.item, replacement: after.item, donePart, donePartId, exerciseIndex: replacedAt }
      }

      return next
    })
  }

  function replacedExercise(item: WorkoutItem): number | undefined {
    const remembered = lastReplace.current

    const untouched = remembered?.replacement === item && locateItem(workout, remembered.donePartId)?.item === remembered.donePart

    return untouched ? remembered.exerciseIndex : undefined
  }

  function undoReplace() {
    const remembered = lastReplace.current
    if (!remembered) {
      return
    }
    lastReplace.current = undefined
    onEdit((current) => restoreReplaced(current, remembered.original, remembered.donePartId))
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

  return { flow, editing, change, remove, replacedExercise, undoReplace }
}

export type OverviewEditor = ReturnType<typeof useOverviewEditor>
