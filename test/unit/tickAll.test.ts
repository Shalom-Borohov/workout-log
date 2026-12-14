import { describe, expect, it } from 'vitest'
import type { SetLog, Workout } from '../../src/domain/types'
import { itemAt, tickAll, untickAll } from '../../src/domain/workoutEdits'
import { done, exercise, itemWorkout, open, seconds } from '../helpers/workouts'

const ref = { section: 0, item: 0 }

const setsOf = (current: Workout): SetLog[][] => itemAt(current, ref).exercises.map((workoutExercise) => workoutExercise.sets)

describe('tickAll', () => {
  it('ticks every open set of a pair and keeps the numbers', () => {
    const pair = itemWorkout([exercise('A', [done(20, 12), open(22, 10)]), exercise('B', [open(null, 30)], seconds(30))])

    expect(setsOf(tickAll(pair, ref))).toEqual([[done(20, 12), done(22, 10)], [done(null, 30)]])
  })

  it('un-skips a skipped exercise', () => {
    const skipped = itemWorkout([{ ...exercise('סקוואט', [done(60, 10), done(60, 10)]), skipped: true }])

    const ticked = itemAt(tickAll(skipped, ref), ref).exercises[0]

    expect(ticked.skipped).toBe(false)
    expect(ticked.sets).toEqual([done(60, 10), done(60, 10)])
  })
})

describe('untickAll', () => {
  const tickedPair = itemWorkout([exercise('A', [done(20, 12), done(22, 10)]), exercise('B', [done(null, 30)], seconds(30))])

  it('unticks every set and keeps the numbers when nothing is remembered', () => {
    expect(setsOf(untickAll(tickedPair, ref, null))).toEqual([[open(20, 12), open(22, 10)], [open(null, 30)]])
  })

  it('puts back the ticks and the skip from before, keeping today’s numbers', () => {
    const before = itemAt(itemWorkout([{ ...exercise('A', [done(15, 12), open(15, 10)]), skipped: true }, exercise('B', [open(null, 30)])]), ref)

    const restored = itemAt(untickAll(tickedPair, ref, before), ref).exercises

    expect(restored.map((workoutExercise) => workoutExercise.sets)).toEqual([[done(20, 12), open(22, 10)], [open(null, 30)]])
    expect(restored.map((workoutExercise) => workoutExercise.skipped)).toEqual([true, false])
  })

  it('unticks every set when the remembered item has another shape', () => {
    const before = itemAt(itemWorkout([exercise('A', [done(20, 12)]), exercise('B', [open(null, 30)])]), ref)

    expect(setsOf(untickAll(tickedPair, ref, before))).toEqual([[open(20, 12), open(22, 10)], [open(null, 30)]])
  })
})
