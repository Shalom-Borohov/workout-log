import { describe, expect, it } from 'vitest'
import { recordSessionId } from '../../src/domain/exerciseTrend'
import type { ExerciseSession } from '../../src/domain/progress'
import type { SetLog, Target } from '../../src/domain/types'
import { done, oct, reps, seconds } from '../helpers/workouts'

const session = (workoutId: string, day: number, sets: SetLog[], target: Target = reps(10)): ExerciseSession => ({
  workoutId,
  startedAt: oct(day),
  target,
  sets,
})

describe('the session that holds the best', () => {
  it('is none without sessions', () => {
    expect(recordSessionId([])).toBeNull()
  })

  it('is a single weighted session', () => {
    expect(recordSessionId([session('a', 12, [done(40, 10)])])).toBe('a')
  })

  it('is the older of two sessions at the same top weight', () => {
    const sessions = [session('newer', 19, [done(50, 8)]), session('older', 12, [done(50, 6)]), session('oldest', 5, [done(30, 10)])]

    expect(recordSessionId(sessions)).toBe('older')
  })

  it('goes by weight when any session has one', () => {
    const sessions = [session('bodyweight', 19, [done(null, 20)]), session('belt', 12, [done(10, 6)])]

    expect(recordSessionId(sessions)).toBe('belt')
  })

  it('is a single session without weight', () => {
    expect(recordSessionId([session('a', 12, [done(null, 8)])])).toBe('a')
  })

  it('is the oldest holder of the most reps when no session has a weight', () => {
    const sessions = [
      session('newest', 26, [done(null, 10)]),
      session('newer', 19, [done(null, 12), done(null, 9)]),
      session('older', 12, [done(null, 12)]),
      session('oldest', 5, [done(null, 8)]),
    ]

    expect(recordSessionId(sessions)).toBe('older')
  })

  it('compares only sessions of the kind trained most recently', () => {
    const sessions = [
      session('timed', 26, [done(null, 45)], seconds(45)),
      session('shorter', 19, [done(null, 30)], seconds(30)),
      session('counted', 12, [done(null, 60)]),
    ]

    expect(recordSessionId(sessions)).toBe('timed')
  })
})
