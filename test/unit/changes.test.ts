import { describe, expect, it } from 'vitest'
import { type Change, changeTally, withChanges } from '../../src/domain/progress'
import type { SetLog, Target, Workout } from '../../src/domain/types'
import { activity, done, exercise, oct, open, reps, seconds, workout } from '../helpers/workouts'

const changesOf = (target: Workout, history: Workout[]) => withChanges(history).find((entry) => entry.id === target.id)?.changes

describe('changes across a switch between reps and time', () => {
  const session = (id: string, day: number, set: SetLog, target: Target) =>
    workout({ id, startedAt: oct(day), exercises: [exercise('פלאנק', [set], target)] })

  it('a bigger amount of the other kind at the same weight is no improvement', () => {
    const counted = session('a', 19, done(20, 10), reps(10))
    const timed = session('now', 26, done(20, 30), seconds(30))

    expect(changesOf(timed, [counted, timed])).toEqual([])
  })

  it('holds in the other direction too', () => {
    const timed = session('a', 19, done(20, 10), seconds(10))
    const counted = session('now', 26, done(20, 30), reps(30))

    expect(changesOf(counted, [timed, counted])).toEqual([])
  })

  it('holds for bodyweight', () => {
    const counted = session('a', 19, done(null, 10), reps(10))
    const timed = session('now', 26, done(null, 30), seconds(30))

    expect(changesOf(timed, [counted, timed])).toEqual([])
  })

  it('a higher weight is still up, below the heaviest ever', () => {
    const heaviest = session('a', 12, done(50, 6), reps(6))
    const counted = session('b', 19, done(20, 10), reps(10))
    const timed = session('now', 26, done(25, 30), seconds(30))

    expect(changesOf(timed, [heaviest, counted, timed])).toEqual([
      { name: 'פלאנק', kind: 'up', set: done(25, 30), target: seconds(30) },
    ])
  })

  it('a new heaviest weight is still a record', () => {
    const counted = session('a', 19, done(20, 10), reps(10))
    const timed = session('now', 26, done(25, 30), seconds(30))

    expect(changesOf(timed, [counted, timed])).toEqual([
      { name: 'פלאנק', kind: 'record', set: done(25, 30), target: seconds(30) },
    ])
  })

  it('compares amounts again from the next session of the new kind', () => {
    const counted = session('a', 12, done(20, 10), reps(10))
    const firstTimed = session('b', 19, done(20, 30), seconds(30))
    const longer = session('now', 26, done(20, 40), seconds(40))

    expect(changesOf(longer, [counted, firstTimed, longer])).toEqual([
      { name: 'פלאנק', kind: 'up', set: done(20, 40), target: seconds(40) },
    ])
  })

  it('reads the kind of a session from the row that was ticked, when the exercise appears twice', () => {
    const untickedCounted = exercise('פלאנק', [open(20, 10)], reps(10))
    const tickedTimed = exercise('פלאנק', [done(20, 30)], seconds(30))
    const twice = workout({ id: 'a', startedAt: oct(19), exercises: [untickedCounted, tickedTimed] })
    const longer = session('now', 26, done(20, 40), seconds(40))

    expect(changesOf(longer, [twice, longer])).toEqual([
      { name: 'פלאנק', kind: 'up', set: done(20, 40), target: seconds(40) },
    ])
  })
})

describe('a best without weight', () => {
  const pullUps = (id: string, day: number, sets: SetLog[], target: Target = reps(10)) =>
    workout({ id, startedAt: oct(day), exercises: [exercise('מתח', sets, target)] })

  it('more reps than every earlier session without weight is a record', () => {
    const first = pullUps('a', 12, [done(null, 8)])
    const second = pullUps('b', 19, [done(null, 10)])
    const current = pullUps('now', 26, [done(null, 12), done(null, 9)])

    expect(changesOf(current, [first, second, current])).toEqual([
      { name: 'מתח', kind: 'record', set: done(null, 12), target: reps(10) },
    ])
  })

  it('equal reps are no record and no improvement', () => {
    const first = pullUps('a', 19, [done(null, 10)])
    const current = pullUps('now', 26, [done(null, 10)])

    expect(changesOf(current, [first, current])).toEqual([])
  })

  it('more reps than last time but fewer than the best is an improvement only', () => {
    const best = pullUps('a', 12, [done(null, 12)])
    const last = pullUps('b', 19, [done(null, 8)])
    const current = pullUps('now', 26, [done(null, 10)])

    expect(changesOf(current, [best, last, current])).toEqual([
      { name: 'מתח', kind: 'up', set: done(null, 10), target: reps(10) },
    ])
  })

  it('a session with a weight in between does not count against sessions without', () => {
    const bodyweight = pullUps('a', 12, [done(null, 10)])
    const belt = pullUps('b', 19, [done(10, 6)])
    const current = pullUps('now', 26, [done(null, 15)])

    expect(changesOf(current, [bodyweight, belt, current])).toEqual([
      { name: 'מתח', kind: 'record', set: done(null, 15), target: reps(10) },
    ])
  })

  it('the first session without weight after weighted ones gets none', () => {
    const belt = pullUps('a', 19, [done(10, 6)])
    const current = pullUps('now', 26, [done(null, 15)])

    expect(changesOf(current, [belt, current])).toEqual([])
  })

  it('a session saved with 0 kg counts as a session without weight', () => {
    const first = pullUps('a', 12, [done(null, 8)])
    const zero = pullUps('b', 19, [done(0, 10)])
    const current = pullUps('now', 26, [done(null, 9)])

    expect(changesOf(zero, [first, zero, current])).toEqual([
      { name: 'מתח', kind: 'record', set: done(null, 10), target: reps(10) },
    ])
    expect(changesOf(current, [first, zero, current])).toEqual([])
  })

  it('compares time with time only', () => {
    const counted = pullUps('a', 5, [done(null, 50)])
    const firstTimed = pullUps('b', 12, [done(null, 30)], seconds(30))
    const longer = pullUps('now', 19, [done(null, 45)], seconds(30))

    expect(changesOf(firstTimed, [counted, firstTimed, longer])).toEqual([])
    expect(changesOf(longer, [counted, firstTimed, longer])).toEqual([
      { name: 'מתח', kind: 'record', set: done(null, 45), target: seconds(30) },
    ])
  })
})

describe('changes per workout', () => {
  it('no changes on first session', () => {
    const current =workout({ id: 'now', startedAt: oct(26), exercises: [exercise('סקוואט', [done(40, 12)])] })

    expect(changesOf(current, [current])).toEqual([])
  })

  it('equal weight more reps is up', () => {
    const history = [
      workout({ id: 'a', startedAt: oct(12), exercises: [exercise('סקוואט', [done(50, 6)])] }),
      workout({ id: 'b', startedAt: oct(19), exercises: [exercise('סקוואט', [done(45, 8)])] }),
    ]

    const current =workout({ id: 'now', startedAt: oct(26), exercises: [exercise('סקוואט', [done(40, 12), done(45, 10)])] })

    expect(changesOf(current, [...history, current])).toEqual([{ name: 'סקוואט', kind: 'up', set: { weight: 45, amount: 10, done: true }, target: reps(10) }])
  })

  it('record beats up', () => {
    const history = [
      workout({ id: 'a', startedAt: oct(12), exercises: [exercise('סקוואט', [done(50, 6)])] }),
      workout({ id: 'b', startedAt: oct(19), exercises: [exercise('סקוואט', [done(45, 8)])] }),
    ]

    const current =workout({ id: 'now', startedAt: oct(26), exercises: [exercise('סקוואט', [done(52.5, 5)])] })

    expect(changesOf(current, [...history, current])).toEqual([{ name: 'סקוואט', kind: 'record', set: { weight: 52.5, amount: 5, done: true }, target: reps(10) }])
  })

  it('reports nothing when the best set did not improve', () => {
    const history = [workout({ id: 'b', startedAt: oct(19), exercises: [exercise('סקוואט', [done(45, 10)])] })]

    const current =workout({ id: 'now', startedAt: oct(26), exercises: [exercise('סקוואט', [done(45, 10), done(40, 12)])] })

    expect(changesOf(current, [...history, current])).toEqual([])
  })

  it('compares only against earlier workouts, in workout order', () => {
    const history = [
      workout({ id: 'b', startedAt: oct(19), exercises: [exercise('סקוואט', [done(45, 10)]), exercise('לחיצת חזה', [done(30, 10)])] }),
      workout({ id: 'later', startedAt: oct(28), exercises: [exercise('סקוואט', [done(90, 10)]), exercise('לחיצת חזה', [done(90, 10)])] }),
    ]

    const current =workout({
      id: 'now',
      startedAt: oct(26),
      exercises: [exercise('לחיצת חזה', [done(30, 12)]), exercise('סקוואט', [done(50, 10)]), exercise('פלאנק', [done(null, 60)])],
    })

    expect(changesOf(current, [...history, current])).toEqual([
      { name: 'לחיצת חזה', kind: 'up', set: { weight: 30, amount: 12, done: true }, target: reps(10) },
      { name: 'סקוואט', kind: 'record', set: { weight: 50, amount: 10, done: true }, target: reps(10) },
    ])
  })
})

describe('withChanges', () => {
  it('attaches each finished workout its changes, newest first', () => {
    const history = [
      workout({ id: 'a', startedAt: oct(12), exercises: [exercise('סקוואט', [done(40, 10)])] }),
      workout({ id: 'c', startedAt: oct(26), exercises: [exercise('סקוואט', [done(40, 12)])] }),
      workout({ id: 'active', startedAt: oct(27), finishedAt: null, exercises: [exercise('סקוואט', [done(60, 12)])] }),
      workout({ id: 'b', startedAt: oct(19), exercises: [exercise('סקוואט', [done(45, 10)])] }),
    ]

    expect(withChanges(history).map((entry) => [entry.id, entry.changes.map((change) => change.kind)])).toEqual([
      ['c', []],
      ['b', ['record']],
      ['a', []],
    ])
  })

  it('keeps activities in place with no changes and without breaking comparisons', () => {
    const history = [
      workout({ id: 'a', startedAt: oct(12), exercises: [exercise('סקוואט', [done(40, 10)])] }),
      activity({ id: 'boxing', startedAt: oct(15) }),
      workout({ id: 'b', startedAt: oct(19), exercises: [exercise('סקוואט', [done(45, 10)])] }),
    ]

    expect(withChanges(history).map((entry) => [entry.id, entry.changes.map((change) => change.kind)])).toEqual([
      ['b', ['record']],
      ['boxing', []],
      ['a', []],
    ])
  })
})

describe('changeTally', () => {
  const change = (name: string, kind: Change['kind']): Change => ({ name, kind, set: done(20, 10), target: reps(10) })

  it('counts improvements before new bests and leaves out kinds with none', () => {
    expect(changeTally([change('סקוואט', 'record'), change('לחיצה', 'up'), change('חתירה', 'up')])).toEqual([
      { kind: 'up', count: 2 },
      { kind: 'record', count: 1 },
    ])
    expect(changeTally([change('סקוואט', 'record')])).toEqual([{ kind: 'record', count: 1 }])
    expect(changeTally([])).toEqual([])
  })
})
