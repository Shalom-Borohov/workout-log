import { describe, expect, it } from 'vitest'
import { isSetHalfTicked, isSetTicked, tickPairSet } from '../../src/domain/pairSet'
import type { Workout, WorkoutExercise, WorkoutItem } from '../../src/domain/types'
import { done, exercise, itemWorkout, oct, open } from '../helpers/workouts'

const REF = { section: 0, item: 0 }

const exercisesOf = (workout: Workout) => workout.sections[0].items[0].exercises

const setsOf = (workout: Workout) => exercisesOf(workout).map((workoutExercise) => workoutExercise.sets)

describe('ticking a set of a pair', () => {
  it('ticks that set in both exercises and keeps the numbers', () => {
    const pair = itemWorkout([
      exercise('מתח', [open(null, 8), open(null, 7)]),
      exercise('מקבילים', [open(10, 12), open(10, 11)]),
    ])

    expect(setsOf(tickPairSet(pair, REF, 1, true))).toEqual([
      [open(null, 8), done(null, 7)],
      [open(10, 12), done(10, 11)],
    ])
  })

  it('unticks that set in both exercises and keeps the numbers', () => {
    const pair = itemWorkout([exercise('מתח', [done(null, 8), done(null, 7)]), exercise('מקבילים', [done(10, 12), open(10, 11)])])

    expect(setsOf(tickPairSet(pair, REF, 0, false))).toEqual([
      [open(null, 8), done(null, 7)],
      [open(10, 12), open(10, 11)],
    ])
  })

  it('ticks the one exercise that has the set in an uneven pair', () => {
    const pair = itemWorkout([exercise('מתח', [open(null, 8)]), exercise('מקבילים', [open(10, 12), open(10, 11)])])

    expect(setsOf(tickPairSet(pair, REF, 1, true))).toEqual([[open(null, 8)], [open(10, 12), done(10, 11)]])
  })
})

describe('a skip when a set of the pair is ticked', () => {
  const skipped = (workoutExercise: WorkoutExercise): WorkoutExercise => ({ ...workoutExercise, skipped: true })

  const skips = (workout: Workout) => exercisesOf(workout).map((workoutExercise) => workoutExercise.skipped)

  it('goes from the whole card, also when only one exercise has the set', () => {
    const pair = itemWorkout([skipped(exercise('מתח', [open(null, 8)])), skipped(exercise('מקבילים', [open(10, 12), open(10, 11)]))])

    expect(skips(tickPairSet(pair, REF, 1, true))).toEqual([false, false])
  })

  it('goes from an exercise skipped alone that has the set, already ticked there or not', () => {
    const openSet = itemWorkout([skipped(exercise('מתח', [open(null, 8), open(null, 8)])), exercise('מקבילים', [open(10, 12), open(10, 12)])])

    const tickedSet = itemWorkout([
      skipped(exercise('מתח', [done(null, 8), open(null, 8)])),
      exercise('מקבילים', [open(10, 12), open(10, 12)]),
    ])

    expect(skips(tickPairSet(openSet, REF, 0, true))).toEqual([false, false])
    expect(skips(tickPairSet(tickedSet, REF, 0, true))).toEqual([false, false])
  })

  it('stays on an exercise skipped alone that has no such set', () => {
    const pair = itemWorkout([skipped(exercise('מתח', [open(null, 8)])), exercise('מקבילים', [open(10, 12), open(10, 11)])])

    expect(skips(tickPairSet(pair, REF, 1, true))).toEqual([true, false])
  })

  it('stays on an untick', () => {
    const pair = itemWorkout([skipped(exercise('מתח', [done(null, 8), open(null, 8)])), exercise('מקבילים', [done(10, 12)])])

    expect(skips(tickPairSet(pair, REF, 0, false))).toEqual([true, false])
  })

  it('stays in a finished workout', () => {
    const pair = itemWorkout([skipped(exercise('מתח', [open(null, 8)])), skipped(exercise('מקבילים', [open(10, 12)]))], oct(26, 11))

    expect(skips(tickPairSet(pair, REF, 0, true))).toEqual([true, true])
  })
})

describe('how much of a set is ticked', () => {
  const item = (exercises: WorkoutExercise[]): WorkoutItem => ({ id: 'p', exercises })

  it('is all of it only when every exercise that has the set is ticked', () => {
    const pair = item([exercise('מתח', [done(null, 8), done(null, 8), open(null, 8)]), exercise('מקבילים', [done(10, 12), open(10, 12)])])

    expect([0, 1, 2].map((set) => isSetTicked(pair, set))).toEqual([true, false, false])
    expect([0, 1, 2].map((set) => isSetHalfTicked(pair, set))).toEqual([false, true, false])
  })

  it('ignores the exercise that has no such set', () => {
    const pair = item([exercise('מתח', [open(null, 8)]), exercise('מקבילים', [open(10, 12), done(10, 12)])])

    expect(isSetTicked(pair, 1)).toBe(true)
    expect(isSetHalfTicked(pair, 1)).toBe(false)
  })
})
