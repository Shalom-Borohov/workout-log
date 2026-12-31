import { amountUnit, formatAmount, formatWeight, LIST_SEPARATOR, setsLabel } from '../../domain/format'
import { targetAmount } from '../../domain/progress'
import type { RoutineSection, Target } from '../../domain/types'
import { type ChangedExercise, type ExercisePlan, versionDifference } from '../../domain/versionDifference'
import { ROUTINES_COPY } from './copy'

const MAX_NAMES = 3

const NAME_SEPARATOR = ', '

const PLAN_SEPARATOR = ' + '

const MISSING_AMOUNT = '?'

const FIRST_STRONG_ISOLATE = '\u2068'

const POP_DIRECTIONAL_ISOLATE = '\u2069'

const isolatedName = (name: string) => `${FIRST_STRONG_ISOLATE}${name}${POP_DIRECTIONAL_ISOLATE}`

function targetText(target: Target): string {
  const amount = targetAmount(target)

  if (amount === 0) {
    return `${MISSING_AMOUNT} ${amountUnit(target)}`
  }

  return target.kind === 'reps' ? `${amount} ${amountUnit(target)}` : formatAmount(amount, target)
}

function planText({ sets, target, weight }: ExercisePlan): string {
  const parts = [setsLabel(sets), targetText(target)]

  return (weight === null ? parts : [...parts, formatWeight(weight)]).join(LIST_SEPARATOR)
}

const changedText = ({ name, plans, tipOnly }: ChangedExercise) =>
  ROUTINES_COPY.changedExercise(
    isolatedName(name),
    tipOnly ? ROUTINES_COPY.otherTips : plans.map(planText).join(PLAN_SEPARATOR),
  )

function namesText(names: string[]): string {
  const shown = names.slice(0, MAX_NAMES).map(isolatedName).join(NAME_SEPARATOR)

  return names.length > MAX_NAMES ? `${shown} ${ROUTINES_COPY.andMore(names.length - MAX_NAMES)}` : shown
}

function changedLines(changed: ChangedExercise[]): string[] {
  const shown = changed.slice(0, MAX_NAMES).map(changedText)

  return changed.length > MAX_NAMES ? [...shown, ROUTINES_COPY.andMore(changed.length - MAX_NAMES)] : shown
}

export function differenceLines(version: RoutineSection[], current: RoutineSection[]): string[] {
  const { added, missing, changed } = versionDifference(version, current)

  const exchanged = [
    ...(added.length > 0 ? [ROUTINES_COPY.withExercises(namesText(added))] : []),
    ...(missing.length > 0 ? [ROUTINES_COPY.withoutExercises(namesText(missing))] : []),
  ]

  const lines = [...(exchanged.length > 0 ? [exchanged.join(LIST_SEPARATOR)] : []), ...changedLines(changed)]

  return lines.length > 0 ? lines : [ROUTINES_COPY.otherArrangement]
}
