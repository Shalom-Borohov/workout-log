import { beats, bestSet, exerciseHistory, exercisesOf, type ExerciseSession, LOCALE } from './progress'
import { DAYS_PER_WEEK, daysSince } from './time'
import type { HiddenFlat, Routine, SetLog, Workout } from './types'

export const FLAT_MIN_SESSIONS = 5

export const FLAT_MIN_WEEKS = 4

export const FLAT_VISIBLE_ROWS = 3

export type FlatExercise = { name: string; since: number; bestWorkoutId: string; weeks: number }

type HeldBest = { best: SetLog; workoutId: string; startedAt: number; after: number; rose: boolean }

const hasNoWeight = (session: ExerciseSession) => bestSet(session.sets)?.weight === null

function comparedSessions(sessions: ExerciseSession[]): ExerciseSession[] {
  const kind = sessions[0].target.kind
  const sameKind = sessions.filter((session) => session.target.kind === kind)
  const latest = sameKind.find((session) => bestSet(session.sets) !== null)

  return latest && hasNoWeight(latest) ? sameKind.filter(hasNoWeight) : sameKind
}

function heldBest(sessions: ExerciseSession[]): HeldBest | null {
  if (sessions.length === 0) {
    return null
  }
  const comparedOldestFirst = comparedSessions(sessions).reverse()
  let held: HeldBest | null = null

  for (const session of comparedOldestFirst) {
    const best = bestSet(session.sets)
    if (!best) {
      continue
    }
    if (!held || beats(best, held.best)) {
      held = { best, workoutId: session.workoutId, startedAt: session.startedAt, after: 0, rose: held !== null }
    } else {
      held.after += 1
    }
  }

  return held
}

const weeksSince = (at: number, now: number) => Math.floor(daysSince(at, now) / DAYS_PER_WEEK)

function flatExercise(name: string, workouts: Workout[], now: number): FlatExercise[] {
  const sessions = exerciseHistory(workouts, name)
  const held = heldBest(sessions)
  if (!held || (held.best.weight === null && !held.rose) || held.after < FLAT_MIN_SESSIONS) {
    return []
  }
  const weeks = weeksSince(held.startedAt, now)
  const recent = weeksSince(sessions[0].startedAt, now) < FLAT_MIN_WEEKS

  return weeks >= FLAT_MIN_WEEKS && recent ? [{ name, since: held.startedAt, bestWorkoutId: held.workoutId, weeks }] : []
}

export const isHidden = (flat: FlatExercise, hidden: HiddenFlat[]) =>
  hidden.some((entry) => entry.name === flat.name && entry.bestWorkoutId === flat.bestWorkoutId)

export function flatExercises(routines: Routine[], workouts: Workout[], now: number): FlatExercise[] {
  const gymNames = new Set(routines.filter((routine) => !routine.daily).flatMap(exercisesOf).map((exercise) => exercise.name))

  return [...gymNames]
    .flatMap((name) => flatExercise(name, workouts, now))
    .sort((first, second) => first.since - second.since || first.name.localeCompare(second.name, LOCALE))
}
