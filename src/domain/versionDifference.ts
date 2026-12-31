import { realWeight } from './limits'
import { targetAmount } from './progress'
import { itemSets } from './routineEdit'
import type { RoutineExercise, RoutineSection } from './types'

export interface ExercisePlan extends Pick<RoutineExercise, 'target' | 'weight'> {
  sets: number
}

export interface ChangedExercise {
  name: string
  plans: ExercisePlan[]
  tipOnly: boolean
}

export interface VersionDifference {
  added: string[]
  missing: string[]
  changed: ChangedExercise[]
}

interface Occurrences {
  plans: ExercisePlan[]
  tips: string[]
}

function occurrencesByName(sections: RoutineSection[]): Map<string, Occurrences> {
  const byName = new Map<string, Occurrences>()

  for (const section of sections) {
    for (const item of section.items) {
      for (const { name, target, weight, tip } of item.exercises) {
        const { plans, tips } = byName.get(name) ?? { plans: [], tips: [] }
        const plan = { sets: itemSets(item, section.sets), target, weight: realWeight(weight) }

        byName.set(name, { plans: [...plans, plan], tips: [...tips, tip] })
      }
    }
  }

  return byName
}

const namesMissingFrom = (other: Map<string, Occurrences>, names: Iterable<string>) =>
  [...names].filter((name) => !other.has(name))

const planKey = ({ sets, target, weight }: ExercisePlan) => [sets, target.kind, targetAmount(target), weight]

const withTips = ({ plans, tips }: Occurrences) => plans.map((plan, index) => [planKey(plan), tips[index]])

const inAnyOrder = (entries: unknown[]) => JSON.stringify(entries.map((entry) => JSON.stringify(entry)).sort())

export function versionDifference(version: RoutineSection[], current: RoutineSection[]): VersionDifference {
  const inVersion = occurrencesByName(version)
  const inCurrent = occurrencesByName(current)

  const changed = [...inVersion].flatMap(([name, occurrences]): ChangedExercise[] => {
    const now = inCurrent.get(name)

    if (!now || inAnyOrder(withTips(occurrences)) === inAnyOrder(withTips(now))) {
      return []
    }

    const { plans } = occurrences

    return [{ name, plans, tipOnly: inAnyOrder(plans.map(planKey)) === inAnyOrder(now.plans.map(planKey)) }]
  })

  return {
    added: namesMissingFrom(inCurrent, inVersion.keys()),
    missing: namesMissingFrom(inVersion, inCurrent.keys()),
    changed,
  }
}
