import { MAX_SECONDS } from './limits'
import { parseNumber } from './numberInput'
import { chronological } from './progress'
import { MINUTE_MS, SECONDS_PER_MINUTE } from './time'
import { summarize } from './timeline'
import type { Workout } from './types'

export const MIN_DURATION_MINUTES = 1

export const MAX_DURATION_MINUTES = MAX_SECONDS / SECONDS_PER_MINUTE

export function isClockPastLimit(startedAt: number, now: number): boolean {
  return now - startedAt > MAX_DURATION_MINUTES * MINUTE_MS
}

export const DEFAULT_DURATION_MINUTES = 60

export function finishMinutes(typed: string, fallback: number): number {
  const minutes = parseNumber(typed)

  if (minutes === null || minutes === 0) {
    return fallback
  }

  return Math.min(Math.max(Math.round(minutes), MIN_DURATION_MINUTES), MAX_DURATION_MINUTES)
}

const isBelievableLength = (minutes: number) => minutes >= MIN_DURATION_MINUTES && minutes < MAX_DURATION_MINUTES

export function usualMinutes(history: Workout[], routineId: string, startedAt: number): number {
  const lengths = chronological(history, startedAt)
    .filter((workout) => workout.routineId === routineId)
    .map((workout) => summarize(workout).minutes)
    .filter(isBelievableLength)
  const latest = lengths.at(-1)

  return latest === undefined ? DEFAULT_DURATION_MINUTES : latest
}

export interface PastTimeProblems {
  inFuture: boolean
  endsAfterNow: boolean
  tooLong: boolean
  valid: boolean
}

export function pastTimeProblems(startedAt: number, minutes: number, now: number): PastTimeProblems {
  const inFuture = startedAt >= now
  const tooLong = minutes > MAX_DURATION_MINUTES
  const endsAfterNow = !inFuture && startedAt + minutes * MINUTE_MS > now
  const valid = Number.isFinite(startedAt) && Number.isInteger(minutes) && minutes > 0 && !inFuture && !tooLong && !endsAfterNow

  return { inFuture, endsAfterNow, tooLong, valid }
}
