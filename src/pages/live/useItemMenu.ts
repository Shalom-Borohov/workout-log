import { type ActionSheetButton, useIonActionSheet } from '@ionic/react'
import { COMMON_COPY } from '../../copy/common'
import { ITEM_EDITOR_COPY } from '../../components/itemEditor/copy'
import { LIVE_COPY } from './copy'
import { exercisesInSet } from '../../domain/pairSet'
import type { WorkoutItem } from '../../domain/types'
import { itemTitle } from '../../domain/workoutEdits'
import type { SetSelection } from './useSetSelection'

interface ItemMenu {
  item: WorkoutItem
  selection: SetSelection
  undoableExercise: (item: WorkoutItem) => number | undefined
  onReplace: (exerciseIndex: number) => void
  onUndoReplace: () => void
  onAddAfter: () => void
  onSummary: () => void
  onEditWorkout: () => void
}

function replaceButtons(item: WorkoutItem, undoable: number | undefined, onReplace: (exerciseIndex: number) => void, onUndoReplace: () => void): ActionSheetButton[] {
  const pair = item.exercises.length > 1

  return item.exercises.map((workoutExercise, exerciseIndex) =>
    exerciseIndex === undoable
      ? { text: LIVE_COPY.undoReplace, handler: onUndoReplace }
      : {
          text: pair ? LIVE_COPY.replaceNamed(workoutExercise.name) : ITEM_EDITOR_COPY.replaceExercise,
          handler: () => onReplace(exerciseIndex),
        },
  )
}

function setButtons(item: WorkoutItem, selection: SetSelection): ActionSheetButton[] {
  if (selection.current === undefined) {
    return []
  }
  const { exercise, set } = selection.current
  const workoutExercise = item.exercises[exercise]
  const { done } = workoutExercise.sets[set]

  const setName =
    item.exercises.length > 1 ? LIVE_COPY.pairSet(set + 1, workoutExercise.name) : LIVE_COPY.setNumber(set + 1)

  const tickOne = {
    text: done ? LIVE_COPY.untickOneNamed(setName) : LIVE_COPY.tickOneNamed(setName),
    handler: () => selection.change(exercise, set, { done: !done }),
  }

  const duplicate = { text: LIVE_COPY.duplicateSetNamed(setName), handler: () => selection.duplicate(exercise, set) }

  const remove = {
    text: LIVE_COPY.removeSetNamed(setName),
    role: 'destructive',
    handler: () => selection.remove(exercise, set),
  }

  return [
    ...(exercisesInSet(item, set).length > 1 ? [tickOne] : []),
    duplicate,
    ...(workoutExercise.sets.length > 1 ? [remove] : []),
  ]
}

export function useItemMenu({ item, selection, undoableExercise, onReplace, onUndoReplace, onAddAfter, onSummary, onEditWorkout }: ItemMenu) {
  const [present] = useIonActionSheet()

  return () =>
    present({
      header: itemTitle(item),
      buttons: [
        ...replaceButtons(item, undoableExercise(item), onReplace, onUndoReplace),
        { text: ITEM_EDITOR_COPY.addExerciseAfter, handler: onAddAfter },
        ...setButtons(item, selection),
        { text: LIVE_COPY.addToSummary, handler: onSummary },
        { text: LIVE_COPY.editTheWorkout, handler: onEditWorkout },
        { text: COMMON_COPY.cancel, role: 'cancel' },
      ],
    })
}
