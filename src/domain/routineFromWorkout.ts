import { targetAmount } from './progress'
import { createRoutine, newItem, withSets } from './routineEdit'
import { routineVersions } from './routineVersions'
import type { Routine, RoutineExercise, RoutineSection, Workout, WorkoutExercise, WorkoutSection } from './types'
import { commonSets, plannedCount } from './workoutStructure'

function startingWeight(candidates: RoutineSection[][], itemId: string, name: string): number | null {
  const matches = candidates.flatMap((sections) => {
    const items = sections.flatMap((section) => section.items)
    const sameItemFirst = [...items.filter((item) => item.id === itemId), ...items]

    return sameItemFirst.flatMap((item) => item.exercises).filter((exercise) => exercise.name === name)
  })

  return matches.length > 0 ? matches[0].weight : null
}

function sameSectionsInOrder(sections: WorkoutSection[], baseSections: RoutineSection[]): (RoutineSection | undefined)[] {
  let next = 0

  return sections.map((section) => {
    const found = baseSections.findIndex((candidate, index) => index >= next && candidate.name === section.name)
    if (found === -1) {
      return undefined
    }
    next = found + 1

    return baseSections[found]
  })
}

function withoutReplacedParts(workout: Workout): WorkoutSection[] {
  const ids = new Set(workout.sections.flatMap((section) => section.items.map((item) => item.id)))

  return workout.sections.map((section) => ({
    ...section,
    items: section.items.filter((item) => !(item.replacedBy && ids.has(item.replacedBy.id))),
  }))
}

function closestFirst(workout: Workout, base: Routine): RoutineSection[][] {
  const candidates = [base.sections, ...routineVersions(base).map((version) => version.sections)]
  const matching = candidates.filter((sections) => plan(sections) === plan(withoutReplacedParts(workout)))

  return [...matching, ...candidates]
}

export function routineFromWorkout(
  workout: Workout,
  base: Routine | undefined,
  ids: () => string,
  now: number,
): Routine {
  const candidates = base ? closestFirst(workout, base) : []

  const toExercise = (itemId: string, { name, target, tip }: WorkoutExercise): RoutineExercise => ({
    name,
    target,
    weight: startingWeight(candidates, itemId, name),
    tip,
  })

  const baseSections = sameSectionsInOrder(workout.sections, base ? candidates[0] : [])
  const allItems = workout.sections.flatMap((section) => section.items)

  const sections = withoutReplacedParts(workout).map((section, sectionIndex): RoutineSection => {
    const baseSection = baseSections[sectionIndex]
    const sets = commonSets(workout.sections[sectionIndex], baseSection?.sets)

    return {
      id: baseSection?.id ?? ids(),
      name: section.name,
      sets,
      items: section.items.map((item) =>
        withSets(
          newItem(
            item.id,
            item.exercises.map((exercise) => toExercise(item.id, exercise)),
          ),
          plannedCount(allItems, item),
          sets,
        ),
      ),
    }
  })

  return base
    ? { ...base, updatedAt: now, sections }
    : createRoutine(ids(), workout.routineName, sections, now)
}

type PlanSource = { name: string; items: { exercises: Pick<RoutineExercise, 'name' | 'target' | 'tip'>[] }[] }[]

function plan(sections: PlanSource): string {
  return JSON.stringify(
    sections.map((section) => [
      section.name,
      section.items.map((item) =>
        item.exercises.map(({ name, target, tip }) => [name, target.kind, targetAmount(target), tip]),
      ),
    ]),
  )
}

export function matchesRoutine(workout: Workout, routine: Routine): boolean {
  return plan(withoutReplacedParts(workout)) === plan(routine.sections)
}
