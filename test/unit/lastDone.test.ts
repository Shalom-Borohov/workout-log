import { describe, expect, it } from 'vitest'
import { lastDoneByRoutine, lastDoneText } from '../../src/domain/lastDone'
import { calendarDaysBetween } from '../../src/domain/time'
import { oct, workout } from '../helpers/workouts'

const NOW = oct(30, 9)

describe('lastDoneText', () => {
  it('says today for a workout earlier today', () => {
    expect(lastDoneText(oct(30, 7), NOW)).toBe('נעשה היום')
  })

  it('says today for a start later than now', () => {
    expect(lastDoneText(oct(31, 0, 5), NOW)).toBe('נעשה היום')
  })

  it('says yesterday for 22:00 yesterday, less than a day ago', () => {
    expect(lastDoneText(oct(29, 22), NOW)).toBe('נעשה אתמול')
  })

  it('says two days in its own word', () => {
    expect(lastDoneText(oct(28, 18), NOW)).toBe('נעשה לפני יומיים')
  })

  it('counts days up to 30', () => {
    expect(lastDoneText(oct(27, 10), NOW)).toBe('נעשה לפני 3 ימים')
    expect(lastDoneText(new Date(2026, 8, 30, 10).getTime(), NOW)).toBe('נעשה לפני 30 ימים')
  })

  it('shows the date after 30 days', () => {
    expect(lastDoneText(new Date(2026, 8, 29, 10).getTime(), NOW)).toBe('נעשה ב־29.9')
  })

  it('adds the year to a date from another year', () => {
    expect(lastDoneText(new Date(2025, 11, 2, 10).getTime(), NOW)).toBe('נעשה ב־2.12.25')
  })
})

describe('calendarDaysBetween', () => {
  it('counts calendar days across a clock change', () => {
    expect(calendarDaysBetween(oct(24, 23, 30), oct(26, 0, 30))).toBe(2)
    expect(calendarDaysBetween(oct(20, 0, 0), oct(30, 23, 59))).toBe(10)
  })
})

describe('lastDoneByRoutine', () => {
  it('keeps the newest start of each routine', () => {
    const history = [
      workout({ id: 'w1', startedAt: oct(20), exercises: [] }),
      workout({ id: 'w2', startedAt: oct(26), exercises: [] }),
      { ...workout({ id: 'w3', startedAt: oct(28), exercises: [] }), routineId: 'r2' },
      workout({ id: 'w4', startedAt: oct(22), exercises: [] }),
    ]

    const lastDone = lastDoneByRoutine(history)

    expect(lastDone.get('r1')).toBe(oct(26))
    expect(lastDone.get('r2')).toBe(oct(28))
    expect(lastDone.get('r3')).toBeUndefined()
  })
})
