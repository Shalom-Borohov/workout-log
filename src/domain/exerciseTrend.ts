import type { ExerciseSession } from './progress'
import type { SetLog } from './types'

function weightsOf(sets: SetLog[]): number[] {
  return sets.flatMap((set) => (set.weight === null ? [] : [set.weight]))
}

const oldest = (holders: ExerciseSession[]) => holders[holders.length - 1].workoutId

function mostAmountSessionId(sessions: ExerciseSession[]): string | null {
  if (sessions.length === 0) {
    return null
  }
  const latestKind = sessions[0].target.kind
  const ofKind = sessions.filter((session) => session.target.kind === latestKind)
  const most = Math.max(...ofKind.flatMap((session) => session.sets.map((set) => set.amount)))

  return oldest(ofKind.filter((session) => session.sets.some((set) => set.amount === most)))
}

export function recordSessionId(sessions: ExerciseSession[]): string | null {
  const weights = weightsOf(sessions.flatMap((session) => session.sets))
  if (weights.length === 0) {
    return mostAmountSessionId(sessions)
  }
  const max = Math.max(...weights)

  return oldest(sessions.filter((session) => session.sets.some((set) => set.weight === max)))
}

export type TrendPoint = { startedAt: number; weight: number }

export function weightTrend(sessions: ExerciseSession[]): TrendPoint[] {
  return [...sessions]
    .sort((first, second) => first.startedAt - second.startedAt)
    .flatMap((session) => {
      const weights = weightsOf(session.sets)

      return weights.length > 0 ? [{ startedAt: session.startedAt, weight: Math.max(...weights) }] : []
    })
}
