import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { guardTapsDuringTransitions } from '../../src/navigation/tapGuard'
import { resetDb, savedWorkout } from '../helpers/db'
import { cardButton, heading, pause, headingButton } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, seconds, workout } from '../helpers/workouts'

const IGNORED_MS = 300

const WELL_PAST_ANY_EARLIER_ADVANCE_MS = 10_000

const WRITES_SETTLED_MS = 50

const oneSetEach = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('א', [open(60, 10)]), exercise('ב', [open(40, 10)]), exercise('ג', [open(30, 10)])],
})

const twoSets = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('א', [open(60, 10), open(60, 10)]), exercise('ב', [open(40, 10)])],
})

const timedSets = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('עמידת ידיים', [open(null, 120), open(null, 120)], seconds(120))],
})

const tick = async (name: string) => fireEvent.click(await screen.findByRole('button', { name, pressed: false }))

const storedDone = async () =>
  (await savedWorkout('w1'))?.sections[0].items.map((item) => item.exercises[0].sets.every((set) => set.done))

const storedSkipped = async () =>
  (await savedWorkout('w1'))?.sections[0].items.map((item) => item.exercises[0].skipped)

describe('taps right after an advance', () => {
  let release = () => {}
  let now = 0

  beforeEach(async () => {
    await resetDb()
    now += WELL_PAST_ANY_EARLIER_ADVANCE_MS
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    Object.defineProperty(document, 'getAnimations', { configurable: true, value: () => [] })
    release = guardTapsDuringTransitions(document)
  })

  afterEach(() => {
    release()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('ignores a second ✓ that lands on the next exercise', async () => {
    await saveWorkout(oneSetEach)
    renderAt('/tabs/timeline/workout/w1')

    await tick('א סט 1')
    await heading('ב')
    now += IGNORED_MS
    await tick('ב סט 1')
    await pause(WRITES_SETTLED_MS)

    expect(await heading('ב')).toBeInTheDocument()
    expect(await storedDone()).toEqual([true, false, false])
  })

  it('takes the next ✓ once the moment has passed', async () => {
    await saveWorkout(oneSetEach)
    renderAt('/tabs/timeline/workout/w1')

    await tick('א סט 1')
    await heading('ב')
    now += IGNORED_MS + 1
    await tick('ב סט 1')

    expect(await heading('ג')).toBeInTheDocument()
  })

  it('ignores a second דלג that lands on the next exercise', async () => {
    await saveWorkout(oneSetEach)
    renderAt('/tabs/timeline/workout/w1')

    fireEvent.click(await cardButton('דלג'))
    await heading('ב')
    now += IGNORED_MS
    fireEvent.click(await cardButton('דלג'))
    await pause(WRITES_SETTLED_MS)

    expect(await heading('ב')).toBeInTheDocument()
    expect(await storedSkipped()).toEqual([true, false, false])
  })

  it('ignores a second סמן הכל that lands on the next exercise', async () => {
    await saveWorkout(twoSets)
    renderAt('/tabs/timeline/workout/w1')

    fireEvent.click(await headingButton('סמן הכל'))
    await heading('ב')
    now += IGNORED_MS
    fireEvent.click(await headingButton('סמן הכל'))
    await pause(WRITES_SETTLED_MS)

    expect(await heading('ב')).toBeInTheDocument()
    expect(await storedDone()).toEqual([true, false])
  })

  it.each([
    ['the last ✓', () => tick('א סט 1')],
    ['the last דלג', async () => fireEvent.click(await cardButton('דלג'))],
  ])('ignores a second tap on סיום האימון right after %s', async (_name, lastTap) => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('א', [open(60, 10)])] }))
    renderAt('/tabs/timeline/workout/w1')

    await lastTap()
    const finishPill = await screen.findByText('סיום האימון')
    now += IGNORED_MS
    fireEvent.click(finishPill)
    await pause(WRITES_SETTLED_MS)

    expect(screen.queryByText('סיכום האימון', { selector: 'ion-title' })).not.toBeInTheDocument()
  })

  it('ignores a second tap on סמן הכל when the exercise stays on screen', async () => {
    await saveWorkout(twoSets)
    renderAt('/tabs/timeline/workout/w1')

    fireEvent.click(await headingButton('סמן הכל'))
    await heading('ב')
    now += IGNORED_MS + 1
    fireEvent.click(await headingButton('סמן הכל'))
    await headingButton('בטל סימון')
    now += IGNORED_MS
    fireEvent.click(await headingButton('בטל סימון'))
    await pause(WRITES_SETTLED_MS)

    expect(await headingButton('בטל סימון')).toBeInTheDocument()
    expect(await storedDone()).toEqual([true, true])
  })

  it('ignores a second tap on בטל סימון, where סמן הכל takes its place', async () => {
    await saveWorkout(twoSets)
    renderAt('/tabs/timeline/workout/w1')

    fireEvent.click(await headingButton('סמן הכל'))
    await heading('ב')
    now += IGNORED_MS + 1
    fireEvent.click(await headingButton('סמן הכל'))
    await headingButton('בטל סימון')
    now += IGNORED_MS + 1
    fireEvent.click(await headingButton('בטל סימון'))
    await headingButton('סמן הכל')
    now += IGNORED_MS
    fireEvent.click(await headingButton('סמן הכל'))
    await pause(WRITES_SETTLED_MS)

    expect(await headingButton('סמן הכל')).toBeInTheDocument()
    expect(await storedDone()).toEqual([true, false])
  })

  it('does not slow down ticking the sets of one exercise', async () => {
    await saveWorkout(twoSets)
    renderAt('/tabs/timeline/workout/w1')

    await tick('א סט 1')
    await tick('א סט 2')

    expect(await heading('ב')).toBeInTheDocument()
  })

  describe('on the clock of a timed set', () => {
    const tapClock = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }))

    beforeEach(async () => {
      await saveWorkout(timedSets)
      renderAt('/tabs/timeline/workout/w1')
    })

    it('ignores a second tap on ▶, where ■ takes its place', async () => {
      await tapClock('הפעלת שעון')
      now += IGNORED_MS
      await tapClock('עצירת שעון')

      expect(screen.getByRole('timer')).toBeInTheDocument()

      now += 1
      await tapClock('עצירת שעון')

      expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    })

    it('ignores a second tap on ■, where ▶ takes its place', async () => {
      await tapClock('הפעלת שעון')
      now += IGNORED_MS + 1
      await tapClock('עצירת שעון')
      now += IGNORED_MS
      await tapClock('הפעלת שעון')

      expect(screen.queryByRole('timer')).not.toBeInTheDocument()

      now += 1
      await tapClock('הפעלת שעון')

      expect(screen.getByRole('timer')).toBeInTheDocument()
    })

    it('ignores a second tap on ▶ that lands on the next set', async () => {
      await tapClock('הפעלת שעון')
      now += IGNORED_MS
      fireEvent.click(await screen.findByText('סט 2', { selector: '.set-title' }))

      expect(screen.getByText('סט 1', { selector: '.current-title' })).toBeInTheDocument()

      now += 1
      fireEvent.click(await screen.findByText('סט 2', { selector: '.set-title' }))

      expect(await screen.findByText('סט 2', { selector: '.current-title' })).toBeInTheDocument()
    })
  })
})
