import { FORMAT_COPY } from '../copy/format'
import { shortDate } from './format'
import { calendarDaysBetween } from './time'
import type { Workout } from './types'

const RELATIVE_DAYS_LIMIT = 30

const YESTERDAY = 1

const TWO_DAYS = 2

export function lastDoneByRoutine(history: Workout[]): Map<string, number> {
  const lastDone = new Map<string, number>()
  for (const workout of history) {
    const known = lastDone.get(workout.routineId)
    if (known === undefined || workout.startedAt > known) {
      lastDone.set(workout.routineId, workout.startedAt)
    }
  }

  return lastDone
}

export function lastDoneText(at: number, now: number): string {
  const days = calendarDaysBetween(at, now)

  if (days < YESTERDAY) {
    return FORMAT_COPY.doneToday
  }
  if (days === YESTERDAY) {
    return FORMAT_COPY.doneYesterday
  }
  if (days === TWO_DAYS) {
    return FORMAT_COPY.doneTwoDaysAgo
  }
  if (days <= RELATIVE_DAYS_LIMIT) {
    return FORMAT_COPY.doneDaysAgo(days)
  }

  return FORMAT_COPY.doneOn(shortDate(at, now))
}
