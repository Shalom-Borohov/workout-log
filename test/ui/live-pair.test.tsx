import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { saveWorkout } from '../../src/data/repo'
import type { SetLog, Workout } from '../../src/domain/types'
import { guardTapsDuringTransitions } from '../../src/navigation/tapGuard'
import { resetDb, savedWorkout } from '../helpers/db'
import { chooseFromMenu, heading, headingButton, openMenu, pause, press, restButton, tickSet } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { LOST_CONNECTION, saveFailureShown } from '../helpers/saveFailure'
import { done, exercise, itemWorkout, oct, open } from '../helpers/workouts'

const POP_CLASS = 'set-check-pop'

const IGNORED_MS = 300

const WELL_PAST_ANY_EARLIER_TAP_MS = 10_000

const WRITES_SETTLED_MS = 50

const pullUps = (...sets: SetLog[]) => exercise('מתח', sets)

const dips = (...sets: SetLog[]) => exercise('מקבילים', sets)

const untouched = () => itemWorkout([pullUps(open(5, 8), open(5, 8)), dips(open(10, 12), open(10, 12))])

const halfTicked = () => itemWorkout([pullUps(done(5, 8), open(5, 8)), dips(open(10, 12), open(10, 12))])

async function openWorkout(workout: Workout) {
  await saveWorkout(workout)
  renderAt('/tabs/timeline/workout/w1')
}

const check = (set: number, pressed?: boolean) => screen.findByRole('button', { name: `מתח + מקבילים סט ${set}`, pressed })

const storedTicks = async () =>
  (await savedWorkout('w1'))?.sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets.map((set) => set.done))

const savesTicks = (ticks: boolean[][]) => waitFor(async () => expect(await storedTicks()).toEqual(ticks))

const rowOpens = async (exerciseAndSet: string) =>
  expect(await screen.findByLabelText(`${exerciseAndSet} משקל`)).toBeInTheDocument()

async function nativeWeightField(exerciseAndSet: string) {
  const field = await screen.findByLabelText(`${exerciseAndSet} משקל`)

  return field.querySelector('input') ?? field
}

beforeEach(async () => {
  await resetDb()
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('the ✓ of a pair', () => {
  it('starts a rest and opens the next set', async () => {
    await openWorkout(untouched())

    await tickSet('מתח + מקבילים סט 1')

    await rowOpens('מתח סט 2')
    expect(restButton()).toBeInTheDocument()
    await savesTicks([
      [true, false],
      [true, false],
    ])
  })

  it('moves to the next exercise after the last set', async () => {
    const pairThenSquat = itemWorkout([pullUps(open(5, 8)), dips(open(10, 12))])

    pairThenSquat.sections[0].items.push({ id: 'i1', exercises: [exercise('סקוואט', [open(60, 10)])] })
    await openWorkout(pairThenSquat)

    await tickSet('מתח + מקבילים סט 1')

    expect(await heading('סקוואט')).toBeInTheDocument()
  })

  it('unticks both exercises of a ticked set, and the rest keeps running', async () => {
    await openWorkout(untouched())
    await tickSet('מתח + מקבילים סט 1')
    await check(1, true)

    await press('מתח + מקבילים סט 1')

    await check(1, false)
    expect(restButton()).toBeInTheDocument()
    await savesTicks([
      [false, false],
      [false, false],
    ])
  })

  it('is named after the one exercise that has the set in an uneven pair', async () => {
    await openWorkout(itemWorkout([pullUps(done(5, 8)), dips(done(10, 12), open(10, 12))]))

    await tickSet('מקבילים סט 2')

    await savesTicks([[true], [true, true]])
  })

  it('saves a number typed in the second exercise right before it', async () => {
    const user = userEvent.setup()
    await openWorkout(untouched())
    await user.click((await screen.findAllByText('מקבילים', { selector: '.set-title' }))[0])
    await user.click(await nativeWeightField('מקבילים סט 1'))
    await user.keyboard('12.5')
    await user.click(await check(1, false))

    await waitFor(async () =>
      expect((await savedWorkout('w1'))?.sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets[0])).toEqual([
        done(5, 8),
        done(12.5, 12),
      ]),
    )
  })

  it('takes back both ticks when the save fails', async () => {
    await openWorkout(untouched())
    await check(1, false)
    vi.spyOn(db.workouts, 'put').mockRejectedValueOnce(LOST_CONNECTION)

    await tickSet('מתח + מקבילים סט 1')
    await saveFailureShown()

    await check(1, false)
    await rowOpens('מתח סט 1')
    await savesTicks([
      [false, false],
      [false, false],
    ])
  })

  it('works on a finished workout, with no rest and no move', async () => {
    const finished = itemWorkout([pullUps(open(5, 8)), dips(open(10, 12))], oct(26, 11))

    finished.sections[0].items.push({ id: 'i1', exercises: [exercise('סקוואט', [open(60, 10)])] })
    await openWorkout(finished)

    await tickSet('מתח + מקבילים סט 1')

    await check(1, true)
    await savesTicks([[true], [true]])
    expect(restButton()).toBeNull()
    expect(await heading('מתח + מקבילים')).toBeInTheDocument()
  })
})

describe('a half-ticked set of a pair', () => {
  it('has an empty ✓ and a mark on the ticked row, open or closed', async () => {
    await openWorkout(halfTicked())
    await check(1, false)

    const closedRow = await screen.findByRole('button', { name: /^מתח סומן/ })

    expect(screen.getAllByLabelText('סומן')).toHaveLength(1)

    fireEvent.click(closedRow)
    await rowOpens('מתח סט 1')

    expect(screen.getAllByLabelText('סומן')).toHaveLength(1)
    expect(within(screen.getByText('מתח', { selector: '.current-title' })).getByLabelText('סומן')).toBeInTheDocument()
  })

  it('has no mark once the ✓ completes it', async () => {
    await openWorkout(halfTicked())

    await tickSet('מתח + מקבילים סט 1')

    await check(1, true)
    expect(screen.queryByLabelText('סומן')).not.toBeInTheDocument()
    await savesTicks([
      [true, false],
      [true, false],
    ])
  })

  it('comes back when the ✓ that completed it is tapped again', async () => {
    await openWorkout(halfTicked())
    await tickSet('מתח + מקבילים סט 1')
    await check(1, true)

    await press('מתח + מקבילים סט 1')

    await check(1, false)
    await savesTicks([
      [true, false],
      [false, false],
    ])
  })

  it('stays complete when another ticked set is unticked right after', async () => {
    await openWorkout(itemWorkout([pullUps(done(5, 8), done(5, 8)), dips(open(10, 12), done(10, 12))]))
    await tickSet('מתח + מקבילים סט 1')
    await check(1, true)

    await press('מתח + מקבילים סט 2')

    await savesTicks([
      [true, false],
      [true, false],
    ])
  })

  it('is unticked whole when something changed after the ✓ that completed it', async () => {
    await openWorkout(halfTicked())
    await tickSet('מתח + מקבילים סט 1')
    await check(1, true)
    fireEvent.click(await screen.findByRole('button', { name: 'הגדלת משקל' }))

    await press('מתח + מקבילים סט 1')

    await savesTicks([
      [false, false],
      [false, false],
    ])
  })
})

describe('the highlighted set of a pair', () => {
  it('is the first one with nothing ticked', async () => {
    await openWorkout(halfTicked())

    await rowOpens('מתח סט 2')
  })

  it('is the first open row when every set was started', async () => {
    await openWorkout(itemWorkout([pullUps(done(5, 8), done(5, 8)), dips(open(10, 12), open(10, 12))]))

    await rowOpens('מקבילים סט 1')
  })
})

describe('ticking only one exercise of a pair', () => {
  it('ticks it from ⋯ with a rest, and unticks it the same way', async () => {
    await openWorkout(untouched())

    await chooseFromMenu('סימון סט 1 · מתח בלבד')

    await savesTicks([
      [true, false],
      [false, false],
    ])
    expect(restButton()).toBeInTheDocument()

    fireEvent.click(await screen.findByRole('button', { name: /^מתח סומן/ }))
    await rowOpens('מתח סט 1')
    await chooseFromMenu('ביטול סימון סט 1 · מתח')

    await savesTicks([
      [false, false],
      [false, false],
    ])
  })

  it('is not offered for a set only one exercise has', async () => {
    await openWorkout(itemWorkout([pullUps(done(5, 8)), dips(done(10, 12), open(10, 12))]))
    await rowOpens('מקבילים סט 2')

    expect((await openMenu()).filter((text) => text?.includes('סימון'))).toEqual([])
  })
})

describe('the pop of a pair’s ✓', () => {
  it('pops on a tick and not on an untick', async () => {
    await openWorkout(untouched())

    await tickSet('מתח + מקבילים סט 1')
    expect(await check(1, true)).toHaveClass(POP_CLASS)

    await press('מתח + מקבילים סט 1')
    expect(await check(1, false)).not.toHaveClass(POP_CLASS)
  })

  it('does not pop on "סמן הכל"', async () => {
    await openWorkout(untouched())

    fireEvent.click(await headingButton('סמן הכל'))

    expect(await check(1, true)).not.toHaveClass(POP_CLASS)
  })
})

describe('taps right after a pair’s ✓', () => {
  let release = () => {}
  let now = 0

  beforeEach(() => {
    now = performance.now() + WELL_PAST_ANY_EARLIER_TAP_MS
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    Object.defineProperty(document, 'getAnimations', { configurable: true, value: () => [] })
    release = guardTapsDuringTransitions(document)
  })

  afterEach(() => {
    release()
    Reflect.deleteProperty(document, 'getAnimations')
  })

  it('are ignored for 300 ms, and the next one counts', async () => {
    await openWorkout(untouched())
    await tickSet('מתח + מקבילים סט 1')
    await check(1, true)

    now += IGNORED_MS
    await press('מתח + מקבילים סט 1')
    await tickSet('מתח + מקבילים סט 2')
    await pause(WRITES_SETTLED_MS)

    expect(await storedTicks()).toEqual([
      [true, false],
      [true, false],
    ])

    now += 1
    await press('מתח + מקבילים סט 1')

    await check(1, false)
  })
})
