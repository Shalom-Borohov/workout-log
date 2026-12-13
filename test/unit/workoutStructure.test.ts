import { describe, expect, it } from 'vitest'
import { NO_HISTORY, previousExerciseLookup, type PreviousExerciseLookup } from '../../src/domain/progress'
import type { RoutineItem, Workout, WorkoutItem } from '../../src/domain/types'
import {
  addItems,
  applyItemEdit,
  asRoutineItem,
  canRemoveItem,
  editItem,
  followIndex,
  moveItem,
  removeItem,
  setCount,
} from '../../src/domain/workoutStructure'
import { withSets } from '../../src/domain/routineEdit'
import { done, exercise, oct, open, reps, routineExercise, seconds, workout } from '../helpers/workouts'

const squatHistory: PreviousExerciseLookup = ({ name }) => ({
  sets: name === 'סקוואט' ? [done(60, 8), done(65, 6)] : null,
  note: '',
})

function sized(counts: number[]): Workout {
  return workout({
    id: 'w1',
    startedAt: oct(26),
    finishedAt: null,
    exercises: counts.map((count, index) => exercise(`תרגיל ${index}`, Array.from({ length: count }, () => open(20, 10)))),
  })
}

const squatItem: RoutineItem = {
  id: 'new',
  sets: 3,
  exercises: [routineExercise({ name: 'סקוואט', target: reps(10), tip: 'גב ישר' })],
}

describe('addItems', () => {
  it('appends the items in order', () => {
    const second = { ...squatItem, id: 'second' }

    expect(addItems(sized([2]), 0, [squatItem, second], NO_HISTORY).sections[0].items.map((item) => item.id).slice(1)).toEqual([
      'new',
      'second',
    ])
  })

  it('appends the item with its own set count, prefilled from history', () => {
    const added = addItems(sized([2]), 0, [squatItem], squatHistory).sections[0].items

    expect(added).toHaveLength(2)
    expect(added[1]).toEqual({
      id: 'new',
      exercises: [
        { name: 'סקוואט', target: reps(10), sets: [open(60, 8), open(65, 6), open(65, 6)], skipped: false, tip: 'גב ישר', note: '' },
      ],
    })
  })

  it('ignores the starting weight when the last session was of the other kind', () => {
    const timedSquat = workout({ id: 'last', startedAt: oct(19), exercises: [exercise('סקוואט', [done(5, 45)], seconds(45))] })
    const previous = previousExerciseLookup([timedSquat], oct(26))
    const item = { ...squatItem, sets: 1, exercises: [routineExercise({ name: 'סקוואט', target: reps(10), weight: 20 })] }

    const added = addItems(sized([2]), 0, [item], previous).sections[0].items[1]

    expect(added.exercises[0].sets).toEqual([open(null, 10)])
  })

  it('without its own count, takes the most common count in the section', () => {
    const item = { ...squatItem, sets: null }

    const counts = (base: Workout) =>
      addItems(base, 0, [item], NO_HISTORY).sections[0].items.at(-1)?.exercises[0].sets.length

    expect(counts(sized([4, 2, 4]))).toBe(4)
    expect(counts(sized([2, 5]))).toBe(2)
    expect(counts(sized([]))).toBe(3)
  })
})

const ids = (target: Workout) => target.sections.map((section) => section.items.map((item) => item.id))

describe('removeItem and moveItem', () => {
  it('removeItem drops the referenced item', () => {
    expect(ids(removeItem(sized([1, 1, 1]), { section: 0, item: 1 }))).toEqual([['i0', 'i2']])
  })

  it('removeItem keeps the last item', () => {
    const original = sized([1])

    expect(canRemoveItem(original)).toBe(false)
    expect(removeItem(original, { section: 0, item: 0 })).toBe(original)
  })

  it('moveItem reorders within one section', () => {
    const original = sized([1, 1, 1])
    const twoSections = { ...original, sections: [{ name: 'חימום', items: [] }, ...original.sections] }

    expect(ids(moveItem(twoSections, 1, 0, 2))).toEqual([[], ['i1', 'i2', 'i0']])
  })
})

const pair: WorkoutItem = {
  id: 'p',
  exercises: [
    { ...exercise('לחיצת חזה', [done(40, 10), open(40, 10)]), tip: 'מרפקים פנימה', note: 'להעלות' },
    exercise('פלאנק', [done(null, 30), open(null, 30)], seconds(30)),
  ],
}

describe('editItem', () => {
  it('edits the item with that id through its routine view, leaving the others', () => {
    const original = sized([2, 2])
    const edited = editItem(original, 'i1', (view) => ({ ...view, sets: 3 }), NO_HISTORY)

    expect(edited.sections[0].items.map((item) => item.exercises[0].sets)).toEqual([
      [open(20, 10), open(20, 10)],
      [open(20, 10), open(20, 10), open(20, 10)],
    ])
    expect(editItem(original, 'missing', (view) => ({ ...view, sets: 3 }), NO_HISTORY)).toBe(original)
  })
})

describe('followIndex', () => {
  const original = sized([1, 1, 1])

  it('follows the current item when it moves', () => {
    expect(followIndex(original, moveItem(original, 0, 0, 2), 0)).toBe(2)
    expect(followIndex(original, moveItem(original, 0, 0, 2), 1)).toBe(0)
  })

  it('stays at the same place when the current item is removed, within range', () => {
    expect(followIndex(original, removeItem(original, { section: 0, item: 1 }), 1)).toBe(1)
    expect(followIndex(original, removeItem(original, { section: 0, item: 2 }), 2)).toBe(1)
  })
})

describe('asRoutineItem', () => {
  it('views a workout item as a routine item without weights', () => {
    expect(asRoutineItem(pair, 3)).toEqual({
      id: 'p',
      sets: 2,
      exercises: [
        { name: 'לחיצת חזה', target: reps(10), weight: null, tip: 'מרפקים פנימה' },
        { name: 'פלאנק', target: seconds(30), weight: null, tip: '' },
      ],
    })
  })

  it('leaves the set count to the section when it matches', () => {
    expect(asRoutineItem(pair, 2).sets).toBeNull()
  })
})

const RUNNING = false

const benchHistory: PreviousExerciseLookup = ({ target }) => ({
  sets: target.kind === 'reps' ? [done(50, 8)] : [done(null, 45)],
  note: '',
})

describe('setCount', () => {
  it('counts the longer side of an uneven pair, as the live card shows it', () => {
    const uneven: WorkoutItem = {
      id: 'u',
      exercises: [exercise('לחיצת חזה', [done(40, 10), done(40, 10)]), exercise('מתח', [done(null, 6), open(null, 6), open(null, 6)])],
    }

    expect(setCount(uneven)).toBe(3)
  })
})

describe('applyItemEdit', () => {
  it('renames and retargets an exercise of the same kind, keeping its ticked sets and note and retargeting the open one', () => {
    const view = asRoutineItem(pair, 2)

    const edited: RoutineItem = {
      ...view,
      exercises: [{ name: 'לחיצת חזה בשיפוע', target: reps(8), weight: null, tip: 'לאט' }, view.exercises[1]],
    }

    expect(applyItemEdit(pair, edited, 2, benchHistory, RUNNING).exercises).toEqual([
      { name: 'לחיצת חזה בשיפוע', target: reps(8), sets: [done(40, 10), open(40, 8)], skipped: false, tip: 'לאט', note: 'להעלות' },
      pair.exercises[1],
    ])
  })

  it('takes the note of the new name when renamed to an exercise that has one', () => {
    const view = asRoutineItem(pair, 2)
    const noted: PreviousExerciseLookup = ({ name }) => ({ sets: null, note: name === 'דדליפט' ? 'גב ישר' : '' })

    const edited: RoutineItem = {
      ...view,
      exercises: [{ ...view.exercises[0], name: 'דדליפט' }, view.exercises[1]],
    }

    expect(applyItemEdit(pair, edited, 2, noted, RUNNING).exercises.map((pairExercise) => pairExercise.note)).toEqual([
      'גב ישר',
      pair.exercises[1].note,
    ])
  })

  it('re-prefills an untouched exercise from the history of its new name and target', () => {
    const fresh: WorkoutItem = { id: 'n', exercises: [exercise('תרגיל חדש', [open(null, 10), open(null, 10)])] }
    const view = asRoutineItem(fresh, 2)
    const edited = { ...view, exercises: [{ ...view.exercises[0], name: 'סקוואט', target: reps(5) }] }

    expect(applyItemEdit(fresh, edited, 2, squatHistory, RUNNING).exercises[0].sets).toEqual([open(60, 8), open(65, 6)])
  })

  it('keeps the ticked sets of an exercise whose kind changed and drops the second one when unpaired', () => {
    const view = asRoutineItem(pair, 2)
    const edited = { ...view, exercises: [{ ...view.exercises[0], target: seconds(60) }] }

    expect(applyItemEdit(pair, edited, 2, benchHistory, RUNNING).exercises).toEqual([
      { name: 'לחיצת חזה', target: seconds(60), sets: [done(40, 10), open(40, 60)], skipped: false, tip: 'מרפקים פנימה', note: 'להעלות' },
    ])
  })

  it('ignores a typed weight when the edit moves an exercise away from the kind of its last session', () => {
    const repsSquat = workout({ id: 'last', startedAt: oct(19), exercises: [exercise('סקוואט', [done(60, 8)])] })
    const previous = previousExerciseLookup([repsSquat], oct(26))
    const current: WorkoutItem = { id: 'n', exercises: [exercise('סקוואט', [open(60, 8)])] }
    const edited = { ...asRoutineItem(current, 1), exercises: [routineExercise({ name: 'סקוואט', target: seconds(45), weight: 20 })] }

    expect(applyItemEdit(current, edited, 1, previous, RUNNING).exercises[0].sets).toEqual([open(null, 45)])
  })

  it('adds a prefilled exercise when paired', () => {
    const single: WorkoutItem = { id: 's', exercises: [pair.exercises[0]] }
    const view = asRoutineItem(single, 2)
    const edited = { ...view, exercises: [...view.exercises, routineExercise({ name: 'מתח', target: reps(6) })] }

    expect(applyItemEdit(single, edited, 2, benchHistory, RUNNING).exercises[1]).toEqual({
      name: 'מתח',
      target: reps(6),
      sets: [open(50, 8), open(50, 8)],
      skipped: false,
      tip: '',
      note: '',
    })
  })

  const setsAfter = (item: WorkoutItem, sets: number | null, sectionSets: number) =>
    applyItemEdit(item, { ...asRoutineItem(item, sectionSets), sets }, sectionSets, benchHistory, RUNNING).exercises.map(
      (itemExercise) => itemExercise.sets,
    )

  it('adds trailing sets copied from the last one', () => {
    expect(setsAfter(pair, 3, 2)).toEqual([
      [done(40, 10), open(40, 10), open(40, 10)],
      [done(null, 30), open(null, 30), open(null, 30)],
    ])
  })

  it('takes the section count when the item has none', () => {
    expect(setsAfter(pair, null, 3)).toEqual([
      [done(40, 10), open(40, 10), open(40, 10)],
      [done(null, 30), open(null, 30), open(null, 30)],
    ])
  })

  it('removes trailing sets but never a done one', () => {
    const item: WorkoutItem = {
      id: 'x',
      exercises: [exercise('סקוואט', [done(60, 10), done(60, 10), open(60, 10), open(60, 10)])],
    }

    expect(setsAfter(item, 3, 4)).toEqual([[done(60, 10), done(60, 10), open(60, 10)]])
    expect(setsAfter(item, 1, 4)).toEqual([[done(60, 10), done(60, 10)]])
  })
})

describe('editing one exercise of a pair with uneven sets', () => {
  const unevenPair: WorkoutItem = {
    id: 'pair',
    exercises: [
      exercise('א', [open(20, 10), open(20, 10), open(20, 10)]),
      exercise('ב', [open(30, 10), open(30, 10)]),
    ],
  }

  const lengths = (item: WorkoutItem) => item.exercises.map((pairExercise) => pairExercise.sets.length)

  const edit = (change: (item: RoutineItem) => RoutineItem) =>
    applyItemEdit(unevenPair, change(asRoutineItem(unevenPair, 3)), 3, NO_HISTORY, RUNNING)

  const editFirst = (item: RoutineItem, change: { tip?: string; name?: string }) => ({
    ...item,
    exercises: item.exercises.map((pairExercise, index) => (index === 0 ? { ...pairExercise, ...change } : pairExercise)),
  })

  const renameSecond = (item: RoutineItem) => ({
    ...item,
    exercises: item.exercises.map((pairExercise, index) => (index === 1 ? { ...pairExercise, name: 'ג' } : pairExercise)),
  })

  it('leaves the other exercise without the set it deleted', () => {
    expect(lengths(edit((item) => editFirst(item, { tip: 'דגש' })))).toEqual([3, 2])
  })

  it('keeps the set count of an exercise renamed with nothing ticked', () => {
    expect(lengths(edit(renameSecond))).toEqual([3, 2])
  })

  it('brings both to the new count when the set count is what was edited', () => {
    expect(lengths(edit((item) => withSets(item, 4, 3)))).toEqual([4, 4])
  })
})
