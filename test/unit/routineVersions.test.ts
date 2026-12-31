import { describe, expect, it } from 'vitest'
import { currentVersion, keepVersion, routineVersions, switchVersion } from '../../src/domain/routineVersions'
import { MINUTE_MS } from '../../src/domain/time'
import type { Routine, RoutineItem } from '../../src/domain/types'
import { oct, reps, routine, routineExercise } from '../helpers/workouts'

const EDITOR = { startNew: false }

const FROM_WORKOUT = { startNew: true }

const CREATED = oct(1)

const later = (minutes: number) => oct(20) + minutes * MINUTE_MS

const legs: Routine = {
  ...routine('r1', 'רגליים', [
    [{ name: 'סקוואט', target: reps(10), weight: 60 }],
    [{ name: 'מתח', target: reps(8) }, { name: 'שכיבות סמיכה', target: reps(12) }],
  ]),
  createdAt: CREATED,
}

const squatReps = (source: Routine, amount: number): Routine => ({
  ...source,
  sections: source.sections.map((section) => ({
    ...section,
    items: section.items.map((item, index) =>
      index === 0 ? { ...item, exercises: [routineExercise({ name: 'סקוואט', target: reps(amount), weight: 60 })] } : item,
    ),
  })),
})

const withItems = (source: Routine, items: RoutineItem[]): Routine => ({
  ...source,
  sections: [{ ...source.sections[0], items }],
})

const edit = (source: Routine, amount: number, now: number, options = EDITOR) =>
  keepVersion(source, squatReps(source, amount), now, options)

const repsByVersion = (source: Routine) =>
  routineVersions(source).map(({ number, sections }) => {
    const { target } = sections[0].items[0].exercises[0]

    return [number, target.kind === 'reps' ? target.reps : null]
  })

describe('keeping versions', () => {
  it('reads a routine with no history as version 1, dated by its creation', () => {
    expect(routineVersions(legs)).toEqual([{ number: 1, changedAt: CREATED, sections: legs.sections }])
  })

  it('keeps the content from before the first edit', () => {
    const edited = edit(legs, 12, later(0))

    expect(repsByVersion(edited)).toEqual([[2, 12], [1, 10]])
    expect(currentVersion(edited)).toEqual({ number: 2, changedAt: later(0), sections: squatReps(legs, 12).sections })
  })

  it('joins edits less than 30 minutes apart into one version', () => {
    const edited = edit(edit(edit(legs, 11, later(0)), 12, later(29)), 13, later(58))

    expect(repsByVersion(edited)).toEqual([[2, 13], [1, 10]])
    expect(currentVersion(edited).changedAt).toBe(later(58))
  })

  it('starts a new version after a 30 minute pause', () => {
    const edited = edit(edit(legs, 11, later(0)), 12, later(30))

    expect(repsByVersion(edited)).toEqual([[3, 12], [2, 11], [1, 10]])
  })

  it('starts a new version when the clock has moved back', () => {
    const edited = edit(edit(legs, 11, later(10)), 12, later(0))

    expect(repsByVersion(edited)).toEqual([[3, 12], [2, 11], [1, 10]])
  })

  it('keeps the first round of editing a new routine in version 1, and starts version 2 later', () => {
    const built = edit(edit(legs, 11, CREATED + 5 * MINUTE_MS), 12, CREATED + 20 * MINUTE_MS)

    expect(repsByVersion(built)).toEqual([[1, 12]])
    expect(repsByVersion(edit(built, 13, later(0)))).toEqual([[2, 13], [1, 12]])
  })
})

describe('versions already in use', () => {
  it('starts a version for an update from a workout, in the middle of a round of editing', () => {
    const updated = edit(edit(legs, 11, later(0)), 12, later(1), FROM_WORKOUT)

    expect(repsByVersion(updated)).toEqual([[3, 12], [2, 11], [1, 10]])
  })

  it('does not write an edit over the version an update from a workout made', () => {
    const edited = edit(edit(legs, 12, later(0), FROM_WORKOUT), 13, later(1))

    expect(repsByVersion(edited)).toEqual([[3, 13], [2, 12], [1, 10]])
  })

  it('does not write an edit over a version switched away from and back to', () => {
    const back = switchVersion(switchVersion(edit(legs, 12, later(0)), 1), 2)

    expect(repsByVersion(edit(back, 13, later(1)))).toEqual([[3, 13], [2, 12], [1, 10]])
  })

  it('does not write an edit over a kept version that editing stepped through', () => {
    const third = edit(edit(legs, 12, later(0)), 14, later(40))
    const steppedThrough = edit(edit(third, 12, later(41)), 11, later(42))

    expect(repsByVersion(steppedThrough)).toEqual([[3, 11], [2, 12], [1, 10]])
  })
})

describe('getting back to a kept version', () => {
  it('leaves nothing extra after + and then −', () => {
    const undone = edit(edit(legs, 11, later(0)), 10, later(1))

    expect(routineVersions(undone)).toEqual([{ number: 1, changedAt: CREATED, sections: legs.sections }])
  })

  it('returns to an older version without a copy of it, and keeps the version it left', () => {
    const second = edit(legs, 12, later(0))
    const back = edit(second, 10, later(60))

    expect(currentVersion(back)).toMatchObject({ number: 1, changedAt: CREATED })
    expect(repsByVersion(back)).toEqual([[2, 12], [1, 10]])
  })

  it('adds nothing when an update from a workout changes nothing', () => {
    const updated = edit(legs, 12, later(0), FROM_WORKOUT)

    expect(edit(updated, 12, later(1), FROM_WORKOUT)).toEqual(updated)
  })
})

describe('what counts as a change', () => {
  it('ignores the name, the colour, daily and archive', () => {
    const renamed = { ...legs, name: 'גב', daily: true, color: 'teal' as const, archived: true }

    expect(keepVersion(legs, renamed, later(0), EDITOR)).toEqual(renamed)
  })

  it('counts splitting a pair', () => {
    const [squat, pair] = legs.sections[0].items
    const split = withItems(legs, [squat, ...pair.exercises.map((exercise, index) => ({ id: `split${index}`, sets: null, exercises: [exercise] }))])

    expect(routineVersions(keepVersion(legs, split, later(0), EDITOR))).toHaveLength(2)
  })

  it('counts moving an exercise to another section', () => {
    const [squat, pair] = legs.sections[0].items
    const [main] = legs.sections
    const together = { ...legs, sections: [main, { id: 's2', name: 'סיום', sets: 3, items: [] }] }
    const moved = { ...legs, sections: [{ ...main, items: [squat] }, { id: 's2', name: 'סיום', sets: 3, items: [pair] }] }

    expect(routineVersions(keepVersion(together, moved, later(0), EDITOR))).toHaveLength(2)
  })

  it('ignores a set count that only moves between the section and its exercises', () => {
    const [main] = legs.sections
    const moved = { ...legs, sections: [{ ...main, sets: 4, items: main.items.map((item) => ({ ...item, sets: 3 })) }] }

    expect(routineVersions(keepVersion(legs, moved, later(0), EDITOR))).toHaveLength(1)
  })

  it('stores the edited sections as they are, so an open exercise keeps its id', () => {
    const [squat, pair] = legs.sections[0].items
    const sameContent = withItems(legs, [{ ...squat, id: 'new' }, pair])

    expect(keepVersion(legs, sameContent, later(0), EDITOR).sections).toEqual(sameContent.sections)
  })
})

describe('switching', () => {
  const second = edit(legs, 12, later(0))

  it('swaps the content and keeps both versions', () => {
    const switched = switchVersion(second, 1)

    expect(switched.sections).toEqual(legs.sections)
    expect(currentVersion(switched)).toMatchObject({ number: 1, changedAt: CREATED })
    expect(repsByVersion(switched)).toEqual([[2, 12], [1, 10]])
  })

  it('leaves the name and the other routine settings', () => {
    expect(switchVersion({ ...second, name: 'גב', daily: true }, 1)).toMatchObject({ name: 'גב', daily: true })
  })

  it('numbers an edit of an older version after the highest', () => {
    const edited = edit(switchVersion(second, 1), 8, later(1))

    expect(repsByVersion(edited)).toEqual([[3, 8], [2, 12], [1, 10]])
  })

  it('returns the routine as it is for the current or an unknown version', () => {
    expect(switchVersion(second, 2)).toBe(second)
    expect(switchVersion(second, 9)).toBe(second)
  })
})
