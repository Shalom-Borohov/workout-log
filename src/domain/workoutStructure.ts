import { prefill, type PreviousExerciseLookup, targetAmount, toWorkoutExercise } from './progress'
import {
  type Change,
  DEFAULT_SETS,
  insertAfter,
  insertBefore,
  itemSets,
  moveItem as moveInList,
  newItem,
  routineExercise,
  withSets,
} from './routineEdit'
import { hasTicked, type ItemRef, itemRefs, withoutLeftoverSkip } from './workoutEdits'
import type { RoutineItem, SetLog, Workout, WorkoutItem, WorkoutSection } from './types'

export function setCount(item: WorkoutItem): number {
  return Math.max(...item.exercises.map((exercise) => exercise.sets.length))
}

export const totalSets = (item: WorkoutItem): number =>
  item.exercises.reduce((total, exercise) => total + exercise.sets.length, 0)

export function plannedCount(items: WorkoutItem[], item: WorkoutItem): number {
  const leftover = items.find((other) => other.replacedBy?.id === item.id)

  return leftover?.replacedBy ? leftover.replacedBy.sets : setCount(item)
}

export function commonSets(section: WorkoutSection, emptyCount = DEFAULT_SETS): number {
  const counts = section.items.filter((item) => !item.replacedBy).map((item) => plannedCount(section.items, item))
  const frequency = (count: number) => counts.filter((other) => other === count).length

  return counts.reduce<number>(
    (best, count) => (frequency(count) > frequency(best) ? count : best),
    counts.length > 0 ? counts[0] : emptyCount,
  )
}

function workoutItems(routineItems: RoutineItem[], section: WorkoutSection, previous: PreviousExerciseLookup): WorkoutItem[] {
  const sectionSets = commonSets(section)

  return routineItems.map((routineItem) => {
    const count = itemSets(routineItem, sectionSets)

    return {
      id: routineItem.id,
      exercises: routineItem.exercises.map((exercise) => toWorkoutExercise(exercise, count, previous)),
    }
  })
}

export function addItems(workout: Workout, sectionIndex: number, routineItems: RoutineItem[], previous: PreviousExerciseLookup): Workout {
  const added = workoutItems(routineItems, workout.sections[sectionIndex], previous)

  return mapItems(workout, sectionIndex, (items) => [...items, ...added])
}

function insertItemsBeside(
  workout: Workout,
  neighbourId: string,
  routineItems: RoutineItem[],
  previous: PreviousExerciseLookup,
  insert: typeof insertAfter,
): Workout {
  const located = locateItem(workout, neighbourId)
  if (!located) {
    return workout
  }
  const added = workoutItems(routineItems, workout.sections[located.ref.section], previous)

  return mapItems(workout, located.ref.section, (items) => insert(items, neighbourId, added))
}

export function insertItemsAfter(workout: Workout, afterId: string, routineItems: RoutineItem[], previous: PreviousExerciseLookup): Workout {
  return insertItemsBeside(workout, afterId, routineItems, previous, insertAfter)
}

export function insertItemsBefore(workout: Workout, beforeId: string, routineItems: RoutineItem[], previous: PreviousExerciseLookup): Workout {
  return insertItemsBeside(workout, beforeId, routineItems, previous, insertBefore)
}

export function mapItems(workout: Workout, sectionIndex: number, change: (items: WorkoutItem[]) => WorkoutItem[]): Workout {
  return {
    ...workout,
    sections: workout.sections.map((section, index) => (index === sectionIndex ? { ...section, items: change(section.items) } : section)),
  }
}

export function canRemoveItem(workout: Workout): boolean {
  return itemRefs(workout).length > 1
}

export function removeItem(workout: Workout, ref: ItemRef): Workout {
  if (!canRemoveItem(workout)) {
    return workout
  }

  return mapItems(workout, ref.section, (items) => items.filter((_, itemIndex) => itemIndex !== ref.item))
}

export function canRemoveSection(section: WorkoutSection): boolean {
  return section.items.length === 0
}

export function removeSection(workout: Workout, sectionIndex: number): Workout {
  if (!canRemoveSection(workout.sections[sectionIndex])) {
    return workout
  }

  return { ...workout, sections: workout.sections.filter((_, index) => index !== sectionIndex) }
}

export const itemIds = (workout: Workout) => workout.sections.flatMap((section) => section.items.map((item) => item.id))

export function followIndex(before: Workout, after: Workout, index: number): number {
  const ids = itemIds(after)
  const kept = ids.indexOf(itemIds(before)[index])

  return kept === -1 ? Math.min(index, ids.length - 1) : kept
}

export function asRoutineItem(item: WorkoutItem, sectionSets: number): RoutineItem {
  const exercises = item.exercises.map(({ name, target, tip }) => ({ ...routineExercise(name, target), tip }))

  return withSets(newItem(item.id, exercises), setCount(item), sectionSets)
}

function resize(sets: SetLog[], count: number): SetLog[] {
  if (count >= sets.length) {
    const last = sets[sets.length - 1]

    return [...sets, ...Array.from({ length: count - sets.length }, () => ({ ...last, done: false }))]
  }

  return sets.slice(0, Math.max(count, sets.findLastIndex((set) => set.done) + 1))
}

const withOpenAmount = (sets: SetLog[], amount: number): SetLog[] => sets.map((set) => (set.done ? set : { ...set, amount }))

export function applyItemEdit(
  item: WorkoutItem,
  edited: RoutineItem,
  sectionSets: number,
  previous: PreviousExerciseLookup,
  finished: boolean,
): WorkoutItem {
  const count = itemSets(edited, sectionSets)
  const countEdited = count !== setCount(item)

  const exercises = edited.exercises.map((exercise, exerciseIndex) => {
    const current = item.exercises.at(exerciseIndex)
    if (!current) {
      return toWorkoutExercise(exercise, count, previous)
    }
    const exerciseCount = countEdited ? count : current.sets.length
    const renamed = current.name !== exercise.name
    const amount = targetAmount(exercise.target)
    const sameKind = current.target.kind === exercise.target.kind
    const keepsSets = ((sameKind || finished) && !renamed) || hasTicked(current)
    const last = previous(exercise)
    const resized = keepsSets ? resize(current.sets, exerciseCount) : prefill(exercise, exerciseCount, last.sets)
    const amountChanged = !sameKind || amount !== targetAmount(current.target)
    const sets = keepsSets && amountChanged ? withOpenAmount(resized, amount) : resized
    const note = renamed && last.note !== '' ? last.note : current.note

    return { ...current, name: exercise.name, target: exercise.target, tip: exercise.tip, sets, note }
  })

  return { ...item, exercises }
}

export type LocatedItem = { ref: ItemRef; item: WorkoutItem; sectionSets: number }

export function locateItem(workout: Workout, id: string): LocatedItem | undefined {
  return workout.sections
    .flatMap((workoutSection, section) => {
      const sectionSets = commonSets(workoutSection)

      return workoutSection.items.map((item, itemIndex) => ({ ref: { section, item: itemIndex }, item, sectionSets }))
    })
    .find(({ item }) => item.id === id)
}

export function editItem(workout: Workout, id: string, change: Change<RoutineItem>, previous: PreviousExerciseLookup): Workout {
  const located = locateItem(workout, id)
  if (!located) {
    return workout
  }
  const { ref, sectionSets } = located
  const item = withoutLeftoverSkip(workout, located.item)
  const edited = applyItemEdit(item, change(asRoutineItem(item, sectionSets)), sectionSets, previous, workout.finishedAt !== null)

  return mapItems(workout, ref.section, (items) => items.map((existing, itemIndex) => (itemIndex === ref.item ? edited : existing)))
}

export function moveItem(workout: Workout, sectionIndex: number, from: number, to: number): Workout {
  return mapItems(workout, sectionIndex, (items) => moveInList(items, from, to))
}
