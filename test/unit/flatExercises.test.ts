import { describe, expect, it } from 'vitest'
import { flatExercises, isHidden } from '../../src/domain/flatExercises'
import type { SetLog } from '../../src/domain/types'
import { dailyRoutine, done, exercise, oct, open, reps, routine, seconds, workout } from '../helpers/workouts'

const PRESS = 'לחיצת חזה'

const gym = [routine('r1', 'אימון גוף מלא', [[{ name: PRESS, target: reps(8) }]])]

const sessions = (days: number[], sets: SetLog[][]) =>
  days.map((day, index) => workout({ id: `w${day}`, startedAt: oct(day), exercises: [exercise(PRESS, sets[index], reps(8))] }))

describe('flatExercises', () => {
  it('lists a weighted exercise with five sessions and four weeks since its best', () => {
    const history = sessions([26, 29, 33, 40, 47, 61], [[done(60, 8)], [done(60, 8)], [done(55, 10)], [done(60, 8)], [done(60, 8)], [done(60, 7)]])

    expect(flatExercises(gym, history, oct(66))).toEqual([{ name: PRESS, since: oct(26), bestWorkoutId: 'w26', weeks: 5 }])
  })

  it('waits for a fifth session after the best, however long ago it was', () => {
    const history = sessions([26, 40, 47, 54, 61], [[done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)]])

    expect(flatExercises(gym, history, oct(68))).toEqual([])
  })

  it('waits for four weeks since the best, however many sessions there were', () => {
    const history = sessions([26, 27, 28, 29, 30, 31], [[done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)]])

    expect(flatExercises(gym, history, oct(53))).toEqual([])
  })

  it('moves the best to a heavier weight', () => {
    const history = sessions([26, 29, 33, 40, 47, 54, 61], [[done(60, 8)], [done(62.5, 6)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)]])

    expect(flatExercises(gym, history, oct(66))).toEqual([{ name: PRESS, since: oct(29), bestWorkoutId: 'w29', weeks: 5 }])
  })

  it('moves the best to more reps at the same weight', () => {
    const history = sessions([26, 29, 33, 40, 47, 54, 61], [[done(60, 8)], [done(60, 9)], [done(60, 9)], [done(60, 8)], [done(60, 9)], [done(60, 9)], [done(60, 9)]])

    expect(flatExercises(gym, history, oct(66))).toEqual([{ name: PRESS, since: oct(29), bestWorkoutId: 'w29', weeks: 5 }])
  })

  it('leaves out an exercise without weight whose best never rose', () => {
    const history = sessions([26, 29, 33, 40, 47, 61], [[done(null, 10)], [done(null, 10)], [done(null, 10)], [done(null, 10)], [done(null, 10)], [done(null, 10)]])

    expect(flatExercises(gym, history, oct(66))).toEqual([])
  })

  it('lists an exercise without weight whose reps rose and then held, from the session that set the best', () => {
    const history = sessions([26, 29, 33, 40, 47, 54, 61], [[done(null, 8)], [done(null, 10)], [done(null, 10)], [done(null, 9)], [done(null, 10)], [done(null, 10)], [done(null, 10)]])

    expect(flatExercises(gym, history, oct(66))).toEqual([{ name: PRESS, since: oct(29), bestWorkoutId: 'w29', weeks: 5 }])
  })

  it('lists a timed exercise without weight whose time rose and then held', () => {
    const history = [26, 29, 33, 40, 47, 54, 61].map((day) =>
      workout({ id: `w${day}`, startedAt: oct(day), exercises: [exercise(PRESS, [done(null, day === 26 ? 30 : 45)], seconds(45))] }),
    )

    expect(flatExercises(gym, history, oct(66))).toEqual([{ name: PRESS, since: oct(29), bestWorkoutId: 'w29', weeks: 5 }])
  })

  it('leaves out an exercise that dropped its weight and is still adding reps', () => {
    const weighted = sessions([5, 8], [[done(60, 8)], [done(60, 8)]])
    const bodyweight = sessions([12, 15, 19, 22, 26, 29, 33], [[done(null, 8)], [done(null, 9)], [done(null, 10)], [done(null, 11)], [done(null, 12)], [done(null, 13)], [done(null, 14)]])

    expect(flatExercises(gym, [...weighted, ...bodyweight], oct(50))).toEqual([])
  })

  it('lists an exercise that dropped its weight, rose once without it and held, counting only the sessions without weight', () => {
    const weighted = sessions([5, 8], [[done(60, 8)], [done(60, 12)]])
    const bodyweight = sessions([12, 15, 19, 22, 26, 29, 33], [[done(null, 8)], [done(null, 10)], [done(null, 10)], [done(null, 10)], [done(null, 10)], [done(null, 10)], [done(null, 10)]])

    expect(flatExercises(gym, [...weighted, ...bodyweight], oct(50))).toEqual([{ name: PRESS, since: oct(15), bestWorkoutId: 'w15', weeks: 5 }])
  })

  it('compares only sessions of the latest kind', () => {
    const counted = sessions([5, 8, 12, 15, 19, 22], [[done(20, 30)], [done(20, 30)], [done(20, 30)], [done(20, 30)], [done(20, 30)], [done(20, 30)]])
    const timed = [54, 61].map((day) => workout({ id: `t${day}`, startedAt: oct(day), exercises: [exercise(PRESS, [done(20, 20)], seconds(20))] }))

    expect(flatExercises(gym, [...counted, ...timed], oct(66))).toEqual([])
  })

  it('leaves out an exercise that no gym routine has', () => {
    const history = sessions([26, 29, 33, 40, 47, 61], [[done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)]])
    const daily = [dailyRoutine('d1', 'בוקר', [[{ name: PRESS, target: reps(8) }]])]

    expect(flatExercises([], history, oct(66))).toEqual([])
    expect(flatExercises(daily, history, oct(66))).toEqual([])
  })

  it('leaves out an exercise not done in the last four weeks', () => {
    const history = sessions([5, 8, 12, 15, 19, 38], [[done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)]])

    expect(flatExercises(gym, history, oct(65))).toEqual([{ name: PRESS, since: oct(5), bestWorkoutId: 'w5', weeks: 8 }])
    expect(flatExercises(gym, history, oct(66))).toEqual([])
  })

  it('counts a skipped row as a session only when it has a ticked set', () => {
    const history = sessions([26, 29, 33, 40, 47, 61], [[done(60, 8)], [done(60, 8)], [open(60, 8)], [done(60, 8)], [done(60, 8)], [done(60, 8)]])
    const skippedWith = (sets: SetLog[]) =>
      workout({ id: 'skip', startedAt: oct(50), exercises: [{ ...exercise(PRESS, sets, reps(8)), skipped: true }] })

    expect(flatExercises(gym, [...history, skippedWith([open(60, 8)])], oct(66))).toEqual([])
    expect(flatExercises(gym, [...history, skippedWith([done(60, 8), open(60, 8)])], oct(66))).toEqual([
      { name: PRESS, since: oct(26), bestWorkoutId: 'w26', weeks: 5 },
    ])
  })

  it('puts the longest flat first and breaks ties A–Z', () => {
    const names = ['סקוואט', 'חתירה', PRESS]
    const routines = [routine('r1', 'אימון גוף מלא', [names.map((name) => ({ name, target: reps(8) }))])]
    const days = [26, 29, 33, 40, 47, 61]
    const history = days.map((day) =>
      workout({
        id: `w${day}`,
        startedAt: oct(day),
        exercises: [
          exercise('סקוואט', [done(day === 29 ? 80 : 70, 8)], reps(8)),
          exercise('חתירה', [done(40, 8)], reps(8)),
          exercise(PRESS, [done(60, 8)], reps(8)),
        ],
      }),
    )
    const later = workout({ id: 'w64', startedAt: oct(64), exercises: [exercise('סקוואט', [done(70, 8)], reps(8))] })

    expect(flatExercises(routines, [...history, later], oct(66)).map((flat) => flat.name)).toEqual(['חתירה', PRESS, 'סקוואט'])
  })
})

describe('isHidden', () => {
  const flat = { name: PRESS, since: oct(26), bestWorkoutId: 'w26', weeks: 5 }

  it('is hidden while the hide holds the same best', () => {
    expect(isHidden(flat, [{ name: PRESS, bestWorkoutId: 'w26' }])).toBe(true)
  })

  it('shows again once a new best replaced the hidden one', () => {
    expect(isHidden({ ...flat, bestWorkoutId: 'w40' }, [{ name: PRESS, bestWorkoutId: 'w26' }])).toBe(false)
  })

  it('ignores a hide of another exercise with the same best workout', () => {
    expect(isHidden(flat, [{ name: 'סקוואט', bestWorkoutId: 'w26' }])).toBe(false)
  })
})
