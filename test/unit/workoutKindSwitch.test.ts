import { describe, expect, it } from 'vitest'
import { NO_HISTORY, type PreviousExerciseLookup } from '../../src/domain/progress'
import { editInWorkout, undoSplit } from '../../src/domain/workoutReplace'
import { editItem } from '../../src/domain/workoutStructure'
import { done, exercise, itemWorkout, oct, open, reps, retarget, seconds } from '../helpers/workouts'

const DONE_PART_ID = 'done-part'

const benchNote: PreviousExerciseLookup = () => ({ sets: null, note: 'ספסל על 3' })

const toSeconds = retarget(0, seconds(45))

describe('switching an exercise between reps and time in a workout', () => {
  it('splits a running exercise with ticked and open sets at its ticks', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 10), open(40, 10)])])

    expect(editInWorkout(squat, 'i0', toSeconds, NO_HISTORY, DONE_PART_ID).sections[0].items).toEqual([
      { id: DONE_PART_ID, exercises: [exercise('סקוואט', [done(40, 10)])], replacedBy: { id: 'i0', sets: 3 } },
      { id: 'i0', exercises: [exercise('סקוואט', [open(null, 45), open(null, 45)], seconds(45))] },
    ])
  })

  it('keeps the note typed today on both parts', () => {
    const noted = { ...exercise('לחיצת חזה', [done(40, 10), open(40, 10)]), note: 'להעלות' }

    const items = editInWorkout(itemWorkout([noted]), 'i0', toSeconds, benchNote, DONE_PART_ID).sections[0].items

    expect(items.map((item) => item.exercises[0].note)).toEqual(['להעלות', 'להעלות'])
  })

  it('edits in place when nothing is ticked', () => {
    const squat = itemWorkout([exercise('סקוואט', [open(40, 10), open(40, 10)])])

    expect(editInWorkout(squat, 'i0', toSeconds, NO_HISTORY, DONE_PART_ID)).toEqual(editItem(squat, 'i0', toSeconds, NO_HISTORY))
  })

  it('edits in place when only the partner has a ticked set', () => {
    const pair = itemWorkout([exercise('סקוואט', [open(40, 10), open(40, 10)]), exercise('מתח', [done(null, 6), open(null, 6)], reps(6))])

    expect(editInWorkout(pair, 'i0', toSeconds, NO_HISTORY, DONE_PART_ID)).toEqual(editItem(pair, 'i0', toSeconds, NO_HISTORY))
  })

  it('keeps every set and tick and changes only the unit when all sets are ticked', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), done(40, 10)])])

    expect(editInWorkout(squat, 'i0', toSeconds, NO_HISTORY, DONE_PART_ID).sections[0].items).toEqual([
      { id: 'i0', exercises: [exercise('סקוואט', [done(40, 10), done(40, 10)], seconds(45))] },
    ])
  })

  it('keeps every set and tick in a finished workout, and the open sets take the new amount', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 10)])], oct(26, 11))

    expect(editInWorkout(squat, 'i0', toSeconds, NO_HISTORY, DONE_PART_ID).sections[0].items).toEqual([
      { id: 'i0', exercises: [exercise('סקוואט', [done(40, 10), open(40, 45)], seconds(45))] },
    ])
  })

  it('puts the exercise back as it was when the split is undone', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(40, 10), open(40, 10), open(40, 10)])])
    const split = editInWorkout(squat, 'i0', toSeconds, NO_HISTORY, DONE_PART_ID)

    expect(undoSplit(split, DONE_PART_ID, squat.sections[0].items[0])).toEqual(squat)
  })
})
