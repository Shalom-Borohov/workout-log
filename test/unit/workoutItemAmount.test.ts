import { describe, expect, it } from 'vitest'
import { NO_HISTORY, type PreviousExerciseLookup } from '../../src/domain/progress'
import { withSets } from '../../src/domain/routineEdit'
import type { SetLog, Workout, WorkoutExercise } from '../../src/domain/types'
import { editItem } from '../../src/domain/workoutStructure'
import { done, exercise, itemWorkout, open, reps, retarget, seconds } from '../helpers/workouts'

const otherWeights: PreviousExerciseLookup = () => ({ sets: [done(80, 5), done(85, 5), done(90, 5)], note: '' })

const running = (...exercises: WorkoutExercise[]): Workout => itemWorkout(exercises)

const setsOf = (edited: Workout, exerciseIndex = 0): SetLog[] => edited.sections[0].items[0].exercises[exerciseIndex].sets

describe('changing an exercise amount in a workout', () => {
  it('gives open sets the new amount and keeps their weights', () => {
    const squat = running(exercise('סקוואט', [open(20, 10), open(20, 10), open(20, 10)]))

    expect(setsOf(editItem(squat, 'i0', retarget(0, reps(11)), NO_HISTORY))).toEqual([open(20, 11), open(20, 11), open(20, 11)])
    expect(setsOf(editItem(squat, 'i0', retarget(0, reps(11)), otherWeights))).toEqual([open(20, 11), open(20, 11), open(20, 11)])
  })

  it('gives every open set the new amount even when prefill made them uneven', () => {
    const squat = running(exercise('סקוואט', [open(60, 8), open(65, 6)]))

    expect(setsOf(editItem(squat, 'i0', retarget(0, reps(11)), NO_HISTORY))).toEqual([open(60, 11), open(65, 11)])
  })

  it('leaves ticked sets as they were', () => {
    const squat = running(exercise('סקוואט', [done(20, 10), open(20, 10)]))

    expect(setsOf(editItem(squat, 'i0', retarget(0, reps(11)), NO_HISTORY))).toEqual([done(20, 10), open(20, 11)])
  })

  it('does the same for a timed exercise', () => {
    const plank = running(exercise('פלאנק', [open(10, 45), open(10, 45)], seconds(45)))

    expect(setsOf(editItem(plank, 'i0', retarget(0, seconds(60)), NO_HISTORY))).toEqual([open(10, 60), open(10, 60)])
  })

  it('reads 45 seconds switched to minutes as 45 minutes on the open sets', () => {
    const plank = running(exercise('פלאנק', [open(10, 45), open(10, 45)], seconds(45)))

    expect(setsOf(editItem(plank, 'i0', retarget(0, seconds(2700)), NO_HISTORY))).toEqual([open(10, 2700), open(10, 2700)])
  })

  it('leaves uneven amounts alone when the amount did not change', () => {
    const uneven = exercise('סקוואט', [open(60, 8), open(65, 6)])
    const pair = running(uneven, exercise('מתח', [open(null, 6), open(null, 6)], reps(6)))

    const tipped = editItem(pair, 'i0', (item) => ({ ...item, exercises: item.exercises.map((current) => ({ ...current, tip: 'לאט' })) }), NO_HISTORY)

    const moreSets = editItem(pair, 'i0', (item) => withSets(item, 3, 2), NO_HISTORY)
    const partnerEdited = editItem(pair, 'i0', retarget(1, reps(8)), NO_HISTORY)

    expect(setsOf(tipped)).toEqual([open(60, 8), open(65, 6)])
    expect(setsOf(moreSets).slice(0, 2)).toEqual([open(60, 8), open(65, 6)])
    expect(setsOf(partnerEdited)).toEqual([open(60, 8), open(65, 6)])
    expect(setsOf(partnerEdited, 1)).toEqual([open(null, 8), open(null, 8)])
  })
})
