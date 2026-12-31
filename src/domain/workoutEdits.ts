import { durationUnit } from './format'
import { realWeight } from './limits'
import { exercisesOf } from './progress'
import { SECONDS_PER_MINUTE } from './time'
import type { SetLog, Target, Workout, WorkoutExercise, WorkoutItem } from './types'

export type ItemRef = { section: number; item: number }

export function itemRefs(workout: Workout): ItemRef[] {
  return workout.sections.flatMap((workoutSection, section) => workoutSection.items.map((_, item) => ({ section, item })))
}

export function itemAt(workout: Workout, ref: ItemRef): WorkoutItem {
  return workout.sections[ref.section].items[ref.item]
}

export function itemTitle(item: { exercises: { name: string }[] }): string {
  return item.exercises.map((exercise) => exercise.name).join(' + ')
}

function isUnfinished(item: WorkoutItem): boolean {
  return item.exercises.some((exercise) => !exercise.skipped && hasOpen(exercise))
}

export function nextUnfinished(workout: Workout, current: number): number | null {
  const index = itemRefs(workout).findIndex((ref, refIndex) => refIndex > current && isUnfinished(itemAt(workout, ref)))

  return index === -1 ? null : index
}

export function currentIndex(workout: Workout): number | null {
  return nextUnfinished(workout, -1)
}

export function firstUnfinished(workout: Workout): number {
  return currentIndex(workout) ?? itemRefs(workout).length - 1
}

const withSkipped = (item: WorkoutItem, skipped: boolean): WorkoutItem => ({
  ...item,
  exercises: item.exercises.map((exercise) => ({ ...exercise, skipped })),
})

export function withoutLeftoverSkip(workout: Workout, item: WorkoutItem): WorkoutItem {
  return workout.finishedAt === null && isDone(item) ? withSkipped(item, false) : item
}

export function mapItem(workout: Workout, ref: ItemRef, edit: (item: WorkoutItem) => WorkoutItem): Workout {
  return {
    ...workout,
    sections: workout.sections.map((section, sectionIndex) =>
      sectionIndex === ref.section
        ? {
            ...section,
            items: section.items.map((item, itemIndex) => (itemIndex === ref.item ? edit(withoutLeftoverSkip(workout, item)) : item)),
          }
        : section,
    ),
  }
}

export function updateSet(workout: Workout, ref: ItemRef, exercise: number, set: number, patch: Partial<SetLog>): Workout {
  return mapItem(workout, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((workoutExercise, exerciseIndex) =>
      exerciseIndex === exercise
        ? {
            ...workoutExercise,
            sets: workoutExercise.sets.map((setLog, setIndex) => (setIndex === set ? { ...setLog, ...patch } : setLog)),
          }
        : workoutExercise,
    ),
  }))
}

export function fillWeight(workout: Workout, ref: ItemRef, exercise: number, set: number, weight: number | null): Workout {
  return mapItem(workout, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((workoutExercise, exerciseIndex) => {
      if (exerciseIndex !== exercise) {
        return workoutExercise
      }
      const old = workoutExercise.sets[set].weight

      const sets = workoutExercise.sets.map((setLog, setIndex) =>
        setIndex === set || (setIndex > set && !setLog.done && (realWeight(setLog.weight) === null || setLog.weight === old))
          ? { ...setLog, weight }
          : setLog,
      )

      return { ...workoutExercise, sets }
    }),
  }))
}

export function editSet(workout: Workout, ref: ItemRef, exercise: number, set: number, patch: Partial<SetLog>): Workout {
  const { weight, ...rest } = patch
  const filled = weight === undefined ? workout : fillWeight(workout, ref, exercise, set, weight)
  const updated = updateSet(filled, ref, exercise, set, rest)

  if (patch.done !== true || workout.finishedAt !== null) {
    return updated
  }
  const wholeCardSkipped = isSkipped(itemAt(workout, ref))

  return mapItem(updated, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((workoutExercise, exerciseIndex) =>
      wholeCardSkipped || exerciseIndex === exercise ? { ...workoutExercise, skipped: false } : workoutExercise,
    ),
  }))
}

export function addSet(workout: Workout, ref: ItemRef): Workout {
  return mapItem(workout, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((exercise) => {
      const last = exercise.sets[exercise.sets.length - 1]

      return { ...exercise, sets: [...exercise.sets, { ...last, done: false }] }
    }),
  }))
}

export function isSkipped(item: WorkoutItem): boolean {
  return !isDone(item) && item.exercises.every((exercise) => exercise.skipped)
}

export function isDone(item: WorkoutItem): boolean {
  return !item.exercises.some(hasOpen)
}

export const hasTicked = (exercise: WorkoutExercise) => exercise.sets.some((set) => set.done)

export const hasOpen = (exercise: WorkoutExercise) => exercise.sets.some((set) => !set.done)

export const isClockable = (exercise: WorkoutExercise, setLog: SetLog | undefined): setLog is SetLog =>
  exercise.target.kind === 'duration' && !exercise.skipped && setLog?.done === false

export function hasTickedSet(item: WorkoutItem): boolean {
  return item.exercises.some(hasTicked)
}

type SetCounts = { done: number; total: number }

const countSets = (sets: SetLog[]): SetCounts => ({ done: sets.filter((set) => set.done).length, total: sets.length })

export function itemSetCounts(item: WorkoutItem): SetCounts {
  return countSets(item.exercises.flatMap((exercise) => exercise.sets))
}

export function workoutProgress(workout: Workout): SetCounts {
  return countSets(exercisesOf(workout).flatMap((exercise) => (exercise.skipped ? exercise.sets.filter((set) => set.done) : exercise.sets)))
}

export function stepValue(current: number | null, delta: number, max: number): number {
  return Math.min(Math.max(current === null ? delta : current + delta, 0), max)
}

export const WEIGHT_STEP = 1

export type AmountUnit = 'reps' | ReturnType<typeof durationUnit>

const AMOUNT_STEPS: Record<AmountUnit, number> = { reps: 1, minutes: SECONDS_PER_MINUTE, seconds: 15 }

export function targetUnit(target: Target): AmountUnit {
  return target.kind === 'reps' ? 'reps' : durationUnit(target)
}

export function unitStep(unit: AmountUnit): number {
  return AMOUNT_STEPS[unit]
}

export function amountStep(target: Target): number {
  return unitStep(targetUnit(target))
}

export function toggleSkip(workout: Workout, ref: ItemRef): Workout {
  return mapItem(workout, ref, (item) => withSkipped(item, !isSkipped(item)))
}

export function tickAll(workout: Workout, ref: ItemRef): Workout {
  return mapItem(workout, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((exercise) => ({
      ...exercise,
      skipped: false,
      sets: exercise.sets.map((set) => ({ ...set, done: true })),
    })),
  }))
}

const sameSetShape = (item: WorkoutItem, other: WorkoutItem) =>
  item.exercises.length === other.exercises.length &&
  item.exercises.every((exercise, exerciseIndex) => exercise.sets.length === other.exercises[exerciseIndex].sets.length)

export function untickAll(workout: Workout, ref: ItemRef, before: WorkoutItem | null): Workout {
  return mapItem(workout, ref, (item) => {
    const restored = before !== null && sameSetShape(item, before) ? before : null

    return {
      ...item,
      exercises: item.exercises.map((exercise, exerciseIndex) => ({
        ...exercise,
        skipped: restored ? restored.exercises[exerciseIndex].skipped : exercise.skipped,
        sets: exercise.sets.map((set, setIndex) => ({
          ...set,
          done: restored ? restored.exercises[exerciseIndex].sets[setIndex].done : false,
        })),
      })),
    }
  })
}

export function setNotes(workout: Workout, ref: ItemRef, notes: string[]): Workout {
  return mapItem(workout, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((exercise, exerciseIndex) => ({ ...exercise, note: notes[exerciseIndex] })),
  }))
}

function mapSets(workout: Workout, ref: ItemRef, exercise: number, edit: (sets: SetLog[]) => SetLog[]): Workout {
  return mapItem(workout, ref, (item) => ({
    ...item,
    exercises: item.exercises.map((workoutExercise, exerciseIndex) =>
      exerciseIndex === exercise ? { ...workoutExercise, sets: edit(workoutExercise.sets) } : workoutExercise,
    ),
  }))
}

export function removeSetAt(workout: Workout, ref: ItemRef, exercise: number, set: number): Workout {
  if (itemAt(workout, ref).exercises[exercise].sets.length <= 1) {
    return workout
  }

  return mapSets(workout, ref, exercise, (sets) => sets.filter((_, setIndex) => setIndex !== set))
}

export function duplicateSetAt(workout: Workout, ref: ItemRef, exercise: number, set: number): Workout {
  return mapSets(workout, ref, exercise, (sets) => sets.toSpliced(set + 1, 0, { ...sets[set], done: false }))
}
