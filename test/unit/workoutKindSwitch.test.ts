import { describe, expect, it } from 'vitest'
import { NO_HISTORY, type PreviousExerciseLookup } from '../../src/domain/progress'
import { editInWorkout } from '../../src/domain/workoutReplace'
import type { Change } from '../../src/domain/routineEdit'
import type { RoutineItem, Workout } from '../../src/domain/types'
import { editItem } from '../../src/domain/workoutStructure'
import { done, exercise, itemWorkout, oct, open, reps, retarget, seconds } from '../helpers/workouts'

const DONE_PART_ID = 'done-part'

const benchNote: PreviousExerciseLookup = () => ({ sets: null, note: 'ספסל על 3' })

const toSeconds = retarget(0, seconds(45))

const switchToSeconds = (workout: Workout, previous: PreviousExerciseLookup = NO_HISTORY) =>
  editInWorkout(workout, 'i0', toSeconds, previous, DONE_PART_ID, undefined)

describe('switching an exercise between reps and time in a workout', () => {
  it('splits a running exercise with ticked and open sets at its ticks', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 10), open(40, 10)])])

    expect(switchToSeconds(squat).workout.sections[0].items).toEqual([
      { id: DONE_PART_ID, exercises: [exercise('סקוואט', [done(40, 10)])], replacedBy: { id: 'i0', sets: 3 } },
      { id: 'i0', exercises: [exercise('סקוואט', [open(null, 45), open(null, 45)], seconds(45))] },
    ])
  })

  it('keeps the note typed today on both parts', () => {
    const noted = { ...exercise('לחיצת חזה', [done(40, 10), open(40, 10)]), note: 'להעלות' }

    const items = switchToSeconds(itemWorkout([noted]), benchNote).workout.sections[0].items

    expect(items.map((item) => item.exercises[0].note)).toEqual(['להעלות', 'להעלות'])
  })

  it('edits in place when nothing is ticked', () => {
    const squat = itemWorkout([exercise('סקוואט', [open(40, 10), open(40, 10)])])

    expect(switchToSeconds(squat)).toEqual({ workout: editItem(squat, 'i0', toSeconds, NO_HISTORY), split: undefined })
  })

  it('edits in place when only the partner has a ticked set', () => {
    const pair = itemWorkout([exercise('סקוואט', [open(40, 10), open(40, 10)]), exercise('מתח', [done(null, 6), open(null, 6)], reps(6))])

    expect(switchToSeconds(pair)).toEqual({ workout: editItem(pair, 'i0', toSeconds, NO_HISTORY), split: undefined })
  })

  it('keeps every set and tick and changes only the unit when all sets are ticked', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), done(40, 10)])])

    expect(switchToSeconds(squat).workout.sections[0].items).toEqual([
      { id: 'i0', exercises: [exercise('סקוואט', [done(40, 10), done(40, 10)], seconds(45))] },
    ])
  })

  it('keeps every set and tick in a finished workout, and the open sets take the new amount', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 10)])], oct(26, 11))

    expect(switchToSeconds(squat).workout.sections[0].items).toEqual([
      { id: 'i0', exercises: [exercise('סקוואט', [done(40, 10), open(40, 45)], seconds(45))] },
    ])
  })

  it('gives the open sets the new amount in a finished workout even when the number stays the same', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 8), open(40, 6)])], oct(26, 11))
    const { workout: switched } = editInWorkout(squat, 'i0', retarget(0, seconds(10)), NO_HISTORY, DONE_PART_ID, undefined)

    expect(switched.sections[0].items[0].exercises[0].sets).toEqual([done(40, 10), open(40, 10), open(40, 10)])
  })

  it('keeps the sets and their weights in a finished workout when nothing is ticked', () => {
    const squat = itemWorkout([exercise('סקוואט', [open(40, 8), open(40, 6)])], oct(26, 11))

    expect(switchToSeconds(squat).workout.sections[0].items[0].exercises[0].sets).toEqual([open(40, 45), open(40, 45)])
  })

  it('does not split a skipped exercise, and it stays skipped', () => {
    const skipped = { ...exercise('סקוואט', [done(40, 10), open(40, 10), open(40, 10)]), skipped: true }

    expect(switchToSeconds(itemWorkout([skipped])).workout.sections[0].items).toEqual([
      { id: 'i0', exercises: [{ ...exercise('סקוואט', [done(40, 10), open(40, 45), open(40, 45)], seconds(45)), skipped: true }] },
    ])
  })

  it('puts the exercise back as it was when it is switched back to reps', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 10), open(40, 10)])])
    const { workout: split, split: pending } = switchToSeconds(squat)
    const toReps: Change<RoutineItem> = retarget(0, reps(10))

    expect(editInWorkout(split, 'i0', toReps, NO_HISTORY, 'other-part', pending)).toEqual({ workout: squat, split: undefined })
  })

  it('undoes by the switched exercise, which moves up when its fully ticked partner drops out', () => {
    const pair = itemWorkout([exercise('מתח', [done(null, 6), done(null, 6)], reps(6)), exercise('סקוואט', [done(40, 10), open(40, 10)])])
    const { workout: split, split: pending } = editInWorkout(pair, 'i0', retarget(1, seconds(45)), NO_HISTORY, DONE_PART_ID, undefined)

    expect(editInWorkout(split, 'i0', retarget(0, reps(10)), NO_HISTORY, 'other-part', pending).workout).toEqual(pair)
  })
})
