import type { Workout, WorkoutExercise, WorkoutItem } from './types'
import { type ItemRef, isSkipped, mapItem } from './workoutEdits'

const hasSet = (exercise: WorkoutExercise, set: number) => set < exercise.sets.length

export function exercisesInSet(item: WorkoutItem, set: number): WorkoutExercise[] {
  return item.exercises.filter((exercise) => hasSet(exercise, set))
}

export function isSetTicked(item: WorkoutItem, set: number): boolean {
  return exercisesInSet(item, set).every((exercise) => exercise.sets[set].done)
}

export function isSetUntouched(item: WorkoutItem, set: number): boolean {
  return exercisesInSet(item, set).every((exercise) => !exercise.sets[set].done)
}

export function isSetHalfTicked(item: WorkoutItem, set: number): boolean {
  return !isSetTicked(item, set) && !isSetUntouched(item, set)
}

export function tickPairSet(workout: Workout, ref: ItemRef, set: number, done: boolean): Workout {
  return mapItem(workout, ref, (item) => {
    const resumes = done && workout.finishedAt === null
    const wholeCardSkipped = isSkipped(item)

    return {
      ...item,
      exercises: item.exercises.map((exercise) => ({
        ...exercise,
        skipped: resumes && (wholeCardSkipped || hasSet(exercise, set)) ? false : exercise.skipped,
        sets: exercise.sets.map((setLog, setIndex) => (setIndex === set ? { ...setLog, done } : setLog)),
      })),
    }
  })
}
