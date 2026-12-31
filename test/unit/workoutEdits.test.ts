import { describe, expect, it } from 'vitest'
import { NO_HISTORY } from '../../src/domain/progress'
import { withSets } from '../../src/domain/routineEdit'
import type { SetLog, Workout, WorkoutExercise } from '../../src/domain/types'
import {
  addSet,
  currentIndex,
  duplicateSetAt,
  editSet,
  fillWeight,
  firstUnfinished,
  isDone,
  isSkipped,
  itemAt,
  itemSetCounts,
  nextUnfinished,
  removeSetAt,
  toggleSkip,
  untickAll,
} from '../../src/domain/workoutEdits'
import { editItem } from '../../src/domain/workoutStructure'
import { done, exercise, itemWorkout, oct, open, workout } from '../helpers/workouts'

const ref = { section: 0, item: 0 }

function pairWorkout(firstSets: SetLog[], secondSets: SetLog[]): Workout {
  const base = workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [] })

  return { ...base, sections: [{ name: 'עיקרי', items: [{ id: 'p', exercises: [exercise('A', firstSets), exercise('B', secondSets)] }] }] }
}

describe('workoutEdits', () => {
  it('firstUnfinished skips done and skipped', () => {
    const skipped = { ...exercise('לחיצת חזה', [open(40, 10)]), skipped: true }

    const active =workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(60, 10), done(60, 10)]), skipped, exercise('חתירה', [done(30, 12), open(30, 12)])],
    })

    expect(firstUnfinished(active)).toBe(2)
  })

  it('currentIndex is the first unfinished item, or null once everything is done or skipped', () => {
    const skipped = { ...exercise('לחיצת חזה', [open(40, 10)]), skipped: true }

    const inProgress = workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(60, 10)]), skipped, exercise('חתירה', [open(30, 12)])],
    })

    const allDone = workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', [done(60, 10)]), skipped] })

    expect(currentIndex(inProgress)).toBe(2)
    expect(currentIndex(allDone)).toBeNull()
  })

  it('addSet copies last set', () => {
    const active =pairWorkout([done(20, 12), done(22, 10)], [done(null, 15)])
    const sets = addSet(active,ref).sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets)

    expect(sets).toEqual([
      [done(20, 12), done(22, 10), open(22, 10)],
      [done(null, 15), open(null, 15)],
    ])
    expect(active.sections[0].items[0].exercises[0].sets).toHaveLength(2)
  })

  it('removeSetAt removes that one set of that exercise and never the last one', () => {
    const active = pairWorkout([done(20, 12), open(22, 10), open(24, 8)], [done(null, 15)])
    const removed = removeSetAt(active, ref, 0, 1)

    expect(removed.sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets)).toEqual([
      [done(20, 12), open(24, 8)],
      [done(null, 15)],
    ])
    expect(removeSetAt(active, ref, 1, 0)).toEqual(active)
  })

  it('duplicateSetAt inserts an unticked copy right after that set of that exercise', () => {
    const active = pairWorkout([done(20, 12), open(24, 8)], [done(null, 15)])

    expect(duplicateSetAt(active, ref, 0, 0).sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets)).toEqual([
      [done(20, 12), open(20, 12), open(24, 8)],
      [done(null, 15)],
    ])
  })

  it('fillWeight carries a new weight down to later open sets that had the old weight or none', () => {
    const active =pairWorkout([done(20, 10), open(20, 10), open(20, 8), open(15, 8), open(null, 8), done(20, 8)], [open(20, 15)])
    const sets = fillWeight(active,ref, 0, 1, 22.5).sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets)

    expect(sets).toEqual([
      [done(20, 10), open(22.5, 10), open(22.5, 8), open(15, 8), open(22.5, 8), done(20, 8)],
      [open(20, 15)],
    ])
  })

  it('fillWeight carries a new weight down to a later open set saved with 0 kg', () => {
    const active = pairWorkout([open(20, 10), open(0, 10)], [open(20, 15)])

    expect(fillWeight(active, ref, 0, 0, 22.5).sections[0].items[0].exercises[0].sets).toEqual([open(22.5, 10), open(22.5, 10)])
  })

  it('editSet fills a weight down and applies the rest of the patch to that set only', () => {
    const active =pairWorkout([open(20, 10), open(20, 10)], [open(20, 15)])
    const sets = editSet(active,ref, 0, 0, { weight: 25, done: true }).sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets)

    expect(sets).toEqual([[done(25, 10), open(25, 10)], [open(20, 15)]])
  })

  it('nextUnfinished passes over skipped and done items after the current one', () => {
    const skipped = { ...exercise('לחיצת חזה', [open(40, 10)]), skipped: true }

    const active =workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [
        exercise('סקוואט', [open(60, 10)]),
        skipped,
        exercise('חתירה', [done(30, 12)]),
        exercise('מתח', [open(null, 8)]),
        exercise('דדליפט', [done(80, 5)]),
      ],
    })

    expect(nextUnfinished(active,0)).toBe(3)
    expect(nextUnfinished(active,3)).toBeNull()
  })
})

const skip = (skippedExercise: WorkoutExercise): WorkoutExercise => ({ ...skippedExercise, skipped: true })

const skippedFlags = (current: Workout) => itemAt(current, ref).exercises.map((itemExercise) => itemExercise.skipped)

describe('skipping the rest of an exercise', () => {
  it('keeps the ticked and open sets as they are', () => {
    const squat = itemWorkout([exercise('סקוואט', [done(60, 10), open(60, 10)])])
    const item = itemAt(toggleSkip(squat, ref), ref)

    expect(isSkipped(item)).toBe(true)
    expect(item.exercises[0].sets).toEqual([done(60, 10), open(60, 10)])
  })

  it('reads an exercise with every set ticked as done, even when it is stored as skipped', () => {
    const item = itemAt(itemWorkout([skip(exercise('סקוואט', [done(60, 10), done(60, 10)]))]), ref)

    expect(isDone(item)).toBe(true)
    expect(isSkipped(item)).toBe(false)
  })

  it('counts the sets of both exercises in a pair', () => {
    const item = itemAt(pairWorkout([done(20, 12), done(20, 12), open(20, 12)], [done(null, 15), open(null, 15), open(null, 15)]), ref)

    expect(itemSetCounts(item)).toEqual({ done: 3, total: 6 })
  })

  it('un-skips both exercises of a pair when a set is ticked in a running workout', () => {
    const pair = itemWorkout([skip(exercise('A', [open(20, 12), open(20, 12)])), skip(exercise('B', [open(null, 15)]))])

    expect(skippedFlags(editSet(pair, ref, 0, 0, { done: true }))).toEqual([false, false])
    expect(skippedFlags(editSet(pair, ref, 0, 0, { weight: 25 }))).toEqual([true, true])
  })

  it('stays skipped when a set is ticked in a finished workout', () => {
    const finished = itemWorkout([skip(exercise('סקוואט', [open(60, 10), open(60, 10)]))], oct(26, 11))

    expect(skippedFlags(editSet(finished, ref, 0, 0, { done: true }))).toEqual([true])
  })

  it('stays skipped in a finished workout when its last open set is ticked and un-ticked', () => {
    const finished = itemWorkout([skip(exercise('סקוואט', [open(60, 10)]))], oct(26, 11))
    const ticked = editSet(finished, ref, 0, 0, { done: true })

    expect(skippedFlags(editSet(ticked, ref, 0, 0, { done: false }))).toEqual([true])
  })

  it('leaves the partner skipped when only it is skipped and the other exercise gets a tick', () => {
    const halfSkipped = itemWorkout([exercise('A', [open(20, 12), open(20, 12)]), skip(exercise('B', [open(null, 15)]))])

    expect(skippedFlags(editSet(halfSkipped, ref, 0, 0, { done: true }))).toEqual([false, true])
  })

  it('un-skips an exercise of a pair that is skipped alone when it gets the tick itself', () => {
    const halfSkipped = itemWorkout([exercise('A', [done(20, 12)]), skip(exercise('B', [open(null, 15), open(null, 15)]))])

    expect(skippedFlags(editSet(halfSkipped, ref, 1, 0, { done: true }))).toEqual([false, false])
  })

  it.each<[string, (current: Workout) => Workout]>([
    ['adding a set', (current) => addSet(current, ref)],
    ['duplicating a set', (current) => duplicateSetAt(current, ref, 0, 0)],
    ['un-ticking a set', (current) => editSet(current, ref, 0, 0, { done: false })],
    ['un-ticking every set', (current) => untickAll(current, ref, null)],
    ['raising the set count in the edit sheet', (current) => editItem(current, 'i0', (item) => withSets(item, 3, 2), NO_HISTORY)],
  ])('%s on a done exercise clears a leftover skip', (_, edit) => {
    const leftover = itemWorkout([skip(exercise('סקוואט', [done(60, 10), done(60, 10)]))])

    expect(skippedFlags(edit(leftover))).toEqual([false])
  })

  it('adding a set to an exercise that is still skipped leaves it skipped', () => {
    const skipped = itemWorkout([skip(exercise('סקוואט', [done(60, 10), open(60, 10)]))])

    expect(skippedFlags(addSet(skipped, ref))).toEqual([true])
  })
})
