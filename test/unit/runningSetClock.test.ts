import { afterEach, describe, expect, it } from 'vitest'
import { readRunningSetClock, saveRunningSetClock } from '../../src/data/runningSetClock'

const savedBeforeTheUpdate = { workoutId: 'w1', itemId: 'i0', exerciseName: 'פלאנק', exercise: 0, set: 1, startedAt: 1000 }

describe('the saved set clock', () => {
  afterEach(() => localStorage.clear())

  it('loads a clock saved before it kept the rest it replaced', () => {
    localStorage.setItem('workout-log:running-set-clock', JSON.stringify(savedBeforeTheUpdate))

    expect(readRunningSetClock()).toEqual(savedBeforeTheUpdate)
  })

  it('keeps the rest it replaced', () => {
    const clock = { ...savedBeforeTheUpdate, replacedRest: { workoutId: 'w1', endsAt: 5000 } }

    saveRunningSetClock(clock)

    expect(readRunningSetClock()).toEqual(clock)
  })

  it('ignores a clock whose replaced rest is broken', () => {
    localStorage.setItem(
      'workout-log:running-set-clock',
      JSON.stringify({ ...savedBeforeTheUpdate, replacedRest: { workoutId: 'w1' } }),
    )

    expect(readRunningSetClock()).toBeNull()
  })
})
