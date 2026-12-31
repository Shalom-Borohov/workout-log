import { realWeight } from './limits'
import { targetAmount } from './progress'
import { itemSets } from './routineEdit'
import { MINUTE_MS } from './time'
import type { Routine, RoutineHistory, RoutineSection, RoutineVersion } from './types'

const VERSION_PAUSE_MS = 30 * MINUTE_MS

export const FIRST_VERSION = 1

export interface KeepOptions {
  startNew: boolean
}

function historyOf(routine: Routine): RoutineHistory {
  return routine.history ?? { number: FIRST_VERSION, changedAt: routine.createdAt, open: true, others: [] }
}

export function currentVersion(routine: Routine): RoutineVersion {
  const { number, changedAt } = historyOf(routine)

  return { number, changedAt, sections: routine.sections }
}

export function routineVersions(routine: Routine): RoutineVersion[] {
  return [currentVersion(routine), ...historyOf(routine).others].sort((first, second) => second.number - first.number)
}

function content(sections: RoutineSection[]): string {
  return JSON.stringify(
    sections.map((section) => [
      section.name,
      section.items.map((item) => [
        itemSets(item, section.sets),
        item.exercises.map(({ name, target, weight, tip }) => [name, target.kind, targetAmount(target), realWeight(weight), tip]),
      ]),
    ]),
  )
}

const sameContent = (first: RoutineSection[], second: RoutineSection[]) => content(first) === content(second)

function isSameRound({ open, changedAt }: RoutineHistory, now: number): boolean {
  const pause = now - changedAt

  return open && pause >= 0 && pause < VERSION_PAUSE_MS
}

const nextNumber = (versions: RoutineVersion[]) => Math.max(...versions.map((version) => version.number)) + 1

export function keepVersion(before: Routine, after: Routine, now: number, { startNew }: KeepOptions): Routine {
  if (sameContent(before.sections, after.sections)) {
    return { ...after, history: before.history }
  }

  const history = historyOf(before)
  const continuing = !startNew && isSameRound(history, now)
  const kept = continuing ? history.others : [...history.others, currentVersion(before)]
  const known = kept.find((version) => sameContent(version.sections, after.sections))

  if (known) {
    const others = kept.filter((version) => version !== known)

    return { ...after, history: { number: known.number, changedAt: known.changedAt, open: false, others } }
  }

  const number = continuing ? history.number : nextNumber(kept)

  return { ...after, history: { number, changedAt: now, open: !startNew, others: kept } }
}

export const closeVersion = (routine: Routine): Routine => ({
  ...routine,
  history: { ...historyOf(routine), open: false },
})

export function switchVersion(routine: Routine, number: number): Routine {
  const { others } = historyOf(routine)
  const chosen = others.find((version) => version.number === number)

  if (!chosen) {
    return routine
  }

  return {
    ...routine,
    sections: chosen.sections,
    history: {
      number,
      changedAt: chosen.changedAt,
      open: false,
      others: [...others.filter((version) => version !== chosen), currentVersion(routine)],
    },
  }
}
