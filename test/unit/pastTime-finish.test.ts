import { describe, expect, it } from 'vitest'
import { finishMinutes, isClockPastLimit, usualMinutes } from '../../src/domain/pastTime'
import { exercise, done, oct, workout } from '../helpers/workouts'

const USUAL = 50

const THREE_HOURS_MS = 10_800_000

describe('isClockPastLimit', () => {
  it('is false at exactly 3 hours', () => {
    expect(isClockPastLimit(1000, 1000 + THREE_HOURS_MS)).toBe(false)
  })

  it('is true one millisecond over 3 hours', () => {
    expect(isClockPastLimit(1000, 1000 + THREE_HOURS_MS + 1)).toBe(true)
  })
})

describe('finishMinutes', () => {
  it.each([
    ['45', 45],
    ['1', 1],
    ['180', 180],
    ['45.6', 46],
    ['45,6', 46],
    ['999', 180],
    ['', USUAL],
    ['   ', USUAL],
    ['0', USUAL],
    ['-5', USUAL],
    ['abc', USUAL],
    ['0.2', 1],
  ])('%j gives %i minutes when the usual length is 50', (typed, minutes) => {
    expect(finishMinutes(typed, USUAL)).toBe(minutes)
  })
})

describe('usualMinutes', () => {
  const NOW = oct(26, 10)

  const finished = (id: string, routineId: string, day: number, minutes: number) => ({
    ...workout({ id, startedAt: oct(day, 10), exercises: [exercise('סקוואט', [done(40, 10)])] }),
    routineId,
    finishedAt: oct(day, 10, minutes),
  })

  it('is 60 with no earlier workout of the routine', () => {
    expect(usualMinutes([finished('other', 'r2', 19, 40)], 'r1', NOW)).toBe(60)
  })

  it('is the length of the latest earlier workout of the same routine', () => {
    const history = [finished('old', 'r1', 12, 30), finished('last', 'r1', 19, 45), finished('other', 'r2', 22, 20)]

    expect(usualMinutes(history, 'r1', NOW)).toBe(45)
  })

  it('ignores a workout that started after this one', () => {
    const history = [finished('last', 'r1', 19, 45), finished('later', 'r1', 28, 20)]

    expect(usualMinutes(history, 'r1', NOW)).toBe(45)
  })

  it('skips a length at the limit and one that rounds to nothing', () => {
    const history = [finished('real', 'r1', 12, 52), finished('forgotten', 'r1', 19, 180), finished('empty', 'r1', 22, 0)]

    expect(usualMinutes(history, 'r1', NOW)).toBe(52)
  })
})
