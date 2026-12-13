import { type PreviousExerciseLookup, toWorkoutExercise } from './progress'
import { type Change, replaceExercise } from './routineEdit'
import type { RoutineExercise, RoutineItem, Workout, WorkoutExercise, WorkoutItem } from './types'
import { hasTicked } from './workoutEdits'
import { asRoutineItem, editItem, type LocatedItem, locateItem, mapItems, plannedCount } from './workoutStructure'

const withSetsWhere = (exercise: WorkoutExercise, done: boolean): WorkoutExercise => ({
  ...exercise,
  sets: exercise.sets.filter((set) => set.done === done),
})

const hasSets = (exercise: WorkoutExercise) => exercise.sets.length > 0

const hasOpen = (exercise: WorkoutExercise) => exercise.sets.some((set) => !set.done)

function continuingCount(replaced: WorkoutExercise): number {
  const setsLeft = replaced.sets.filter((set) => !set.done).length

  return setsLeft > 0 ? setsLeft : replaced.sets.length
}

function splitAtTicked(workout: Workout, located: LocatedItem, exerciseIndex: number, fresh: WorkoutExercise, donePartId: string): Workout {
  const { ref, item } = located

  const donePart: WorkoutItem = {
    id: donePartId,
    exercises: item.exercises.map((current) => withSetsWhere(current, true)).filter(hasSets),
    replacedBy: { id: item.id, sets: plannedCount(workout.sections.flatMap((section) => section.items), item) },
  }

  const continuing: WorkoutItem = {
    id: item.id,
    exercises: item.exercises
      .map((current, index) => (index === exerciseIndex ? fresh : withSetsWhere(current, false)))
      .filter(hasSets),
  }

  return mapItems(workout, ref.section, (items) =>
    items.flatMap((existing, itemIndex) => (itemIndex === ref.item ? [donePart, continuing] : [existing])),
  )
}

export function replaceInWorkout(
  workout: Workout,
  id: string,
  exerciseIndex: number,
  exercise: RoutineExercise,
  previous: PreviousExerciseLookup,
  donePartId: string,
): Workout {
  const located = locateItem(workout, id)
  if (!located) {
    return workout
  }
  const replaced = located.item.exercises.at(exerciseIndex)
  if (!replaced) {
    return workout
  }
  const replacedBySelf = replaced.name === exercise.name
  if (replacedBySelf || !hasTicked(replaced)) {
    return editItem(workout, id, (edited) => replaceExercise(edited, exerciseIndex, exercise), previous)
  }

  return splitAtTicked(workout, located, exerciseIndex, toWorkoutExercise(exercise, continuingCount(replaced), previous), donePartId)
}

type KindSwitch = { index: number; replaced: WorkoutExercise; switched: RoutineExercise }

export function kindSwitch(workout: Workout, item: WorkoutItem, edited: RoutineItem): KindSwitch | undefined {
  if (workout.finishedAt !== null) {
    return undefined
  }

  return edited.exercises
    .flatMap((switched, index) => {
      const replaced = item.exercises.at(index)

      return replaced ? [{ index, replaced, switched }] : []
    })
    .find(({ replaced, switched }) => replaced.target.kind !== switched.target.kind && hasTicked(replaced) && hasOpen(replaced))
}

export function editInWorkout(
  workout: Workout,
  id: string,
  change: Change<RoutineItem>,
  previous: PreviousExerciseLookup,
  donePartId: string,
): Workout {
  const located = locateItem(workout, id)
  if (!located) {
    return workout
  }
  const edited = change(asRoutineItem(located.item, located.sectionSets))
  const split = kindSwitch(workout, located.item, edited)
  if (!split) {
    return editItem(workout, id, () => edited, previous)
  }
  const { index, replaced, switched } = split
  const fresh = { ...toWorkoutExercise(switched, continuingCount(replaced), previous), note: replaced.note }

  return splitAtTicked(workout, located, index, fresh, donePartId)
}

export const undoSplit = (workout: Workout, donePartId: string, original: WorkoutItem): Workout => ({
  ...workout,
  sections: workout.sections.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.id !== donePartId).map((item) => (item.id === original.id ? original : item)),
  })),
})
