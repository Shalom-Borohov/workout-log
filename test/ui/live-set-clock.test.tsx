import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { readRunningSetClock } from '../../src/data/runningSetClock'
import type { WorkoutExercise } from '../../src/domain/types'
import { resetDb, savedWorkout } from '../helpers/db'
import { ionElement } from '../helpers/ionic'
import { cardButton, chooseFromMenu, restButton, setVisibility, spyPlayed } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, reps, seconds, workout } from '../helpers/workouts'

const activeWith = (exercises: WorkoutExercise[]) => workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises })

const handstands = activeWith([exercise('עמידת ידיים', [open(null, 120), open(null, 120)], seconds(120))])

function setUp() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(oct(26, 9, 30))

  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
}

async function passTime(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms)
  })
}

const startClock = async () => fireEvent.click(await screen.findByRole('button', { name: 'הפעלת שעון' }))

beforeEach(async () => {
  await resetDb()
  await saveWorkout(handstands)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('set clock', () => {
  it('counts up from the start button on a timed set', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await passTime(5_000)

    expect(screen.getByRole('timer')).toHaveTextContent('0:05')
  })

  it('offers no clock on a reps set, on a ticked set or in a finished workout', async () => {
    await saveWorkout(
      activeWith([exercise('עמידת ידיים', [done(null, 120)], seconds(120)), exercise('סקוואט', [open(60, 10)])]),
    )
    setUp()
    const { unmount } = renderAt('/tabs/timeline/workout/w1')

    await screen.findByRole('button', { name: 'סקוואט סט 1', pressed: false })
    expect(screen.queryByRole('button', { name: 'הפעלת שעון' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('הקודם', { selector: 'ion-button' }))
    fireEvent.click(await screen.findByText('סט 1', { selector: '.set-title' }))
    await screen.findByText('עמידת ידיים', { selector: 'h1' })
    expect(screen.queryByRole('button', { name: 'הפעלת שעון' })).not.toBeInTheDocument()

    unmount()
    await saveWorkout({ ...handstands, finishedAt: oct(26, 11) })
    renderAt('/tabs/timeline/workout/w1')

    await screen.findByText('עריכת אימון', { selector: 'ion-title div' })
    expect(screen.queryByRole('button', { name: 'הפעלת שעון' })).not.toBeInTheDocument()
  })

  it('turns green with one sound when the set time is reached, and keeps counting', async () => {
    setUp()
    const played = spyPlayed()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    played.length = 0
    await passTime(119_000)

    expect(screen.getByRole('timer')).not.toHaveClass('set-clock-reached')

    await passTime(1_000)
    await passTime(10_000)

    expect(played).toEqual([false])
    expect(screen.getByRole('timer')).toHaveClass('set-clock-reached')
    expect(screen.getByRole('timer')).toHaveTextContent('2:10')
  })

  it('stops on ✓ and keeps the set time, then starts the rest', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await passTime(30_000)
    fireEvent.click(screen.getByRole('button', { name: 'עמידת ידיים סט 1', pressed: false }))

    expect(screen.queryByText('0:30')).not.toBeInTheDocument()
    await waitFor(() => expect(restButton()).not.toBeNull())
    expect(screen.getByRole('button', { name: 'הפעלת שעון' })).toBeInTheDocument()
    expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0].sets[0]).toEqual({
      weight: null,
      amount: 120,
      done: true,
    })
  })

  it('resets with ■ and starts again from zero', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await passTime(30_000)
    fireEvent.click(screen.getByRole('button', { name: 'עצירת שעון' }))

    expect(screen.queryByRole('timer')).not.toBeInTheDocument()

    await startClock()

    expect(screen.getByRole('timer')).toHaveTextContent('0:00')
  })

  it('stops a running rest when started', async () => {
    await saveWorkout(activeWith([exercise('עמידת ידיים', [open(null, 120), open(null, 120), open(null, 120)], seconds(120))]))
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    fireEvent.click(await screen.findByRole('button', { name: 'עמידת ידיים סט 1', pressed: false }))
    await waitFor(() => expect(restButton()).not.toBeNull())
    await startClock()

    expect(restButton()).toBeNull()
  })

  it('stops when the set of a pair is ticked, and logs the time on the stepper', async () => {
    const paired = activeWith([])

    paired.sections[0].items = [
      { id: 'p', exercises: [exercise('עמידת ידיים', [open(null, 60)], seconds(60)), exercise('מתח', [open(null, 8)])] },
    ]
    await saveWorkout(paired)
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    fireEvent.click(await screen.findByRole('button', { name: 'עמידת ידיים + מתח סט 1', pressed: false }))

    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    await waitFor(async () =>
      expect((await savedWorkout('w1'))?.sections[0].items[0].exercises.map((pairExercise) => pairExercise.sets)).toEqual([
        [done(null, 60)],
        [done(null, 8)],
      ]),
    )
  })

  it('stops when a set is duplicated', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await chooseFromMenu('שכפול סט 1')

    await waitFor(() => expect(document.querySelector('.set-clock-time')).toBeNull())
  })

  it('keeps counting after a reload, and primes the sound on the first tap', async () => {
    const user = setUp()
    const { unmount } = renderAt('/tabs/timeline/workout/w1')

    await startClock()
    unmount()
    const played = spyPlayed()
    await passTime(30_000)
    renderAt('/tabs/timeline/workout/w1')

    expect(await screen.findByRole('timer')).toHaveTextContent('0:30')

    await user.click(await screen.findByText('עמידת ידיים', { selector: 'h1' }))

    expect(played).toEqual([true])
  })

  it('keeps the screen awake on another page until the time is reached', async () => {
    const release = vi.fn(() => Promise.resolve())
    const request = vi.fn(() => Promise.resolve({ release }))

    setUp()
    const { unmount } = renderAt('/tabs/timeline/workout/w1')

    await startClock()
    unmount()
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
    renderAt('/tabs/timeline')

    await waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
    expect(release).not.toHaveBeenCalled()

    await passTime(120_000)

    await waitFor(() => expect(release).toHaveBeenCalled())
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('moves the ring when the time changes', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    const played = spyPlayed()
    await passTime(120_000)

    expect(played).toEqual([false])
    expect(screen.getByRole('timer')).toHaveClass('set-clock-reached')

    fireEvent.click(screen.getByRole('button', { name: 'הגדלת זמן' }))
    await waitFor(() => expect(screen.getByRole('timer')).not.toHaveClass('set-clock-reached'))
    fireEvent.click(screen.getByRole('button', { name: 'הקטנת זמן' }))
    await waitFor(() => expect(screen.getByRole('timer')).toHaveClass('set-clock-reached'))

    expect(played).toEqual([false])

    fireEvent.click(screen.getByRole('button', { name: 'הגדלת זמן' }))
    await waitFor(() => expect(screen.getByRole('timer')).not.toHaveClass('set-clock-reached'))
    await passTime(60_000)

    expect(played).toEqual([false, false])
    expect(screen.getByRole('timer')).toHaveClass('set-clock-reached')
  })

  it('stops when a set is deleted', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await chooseFromMenu('מחיקת סט 1')

    await waitFor(() => expect(document.querySelector('.set-clock-time')).toBeNull())
  })

  it('stops when the exercise is skipped', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    fireEvent.click(await cardButton('דלג'))

    await waitFor(() => expect(readRunningSetClock()).toBeNull())
  })

  it('stays silent when the time is reached while the app is away', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    const played = spyPlayed()
    await setVisibility('hidden')
    vi.setSystemTime(Date.now() + 200_000)
    await setVisibility('visible')
    await passTime(1000)

    expect(played).toEqual([])
    expect(screen.getByText('הגיע הזמן', { selector: 'span[role="status"]' })).toBeInTheDocument()
  })

  it('stops when the exercise switches to reps', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await waitFor(() => expect(readRunningSetClock()).not.toBeNull())
    await saveWorkout(activeWith([exercise('עמידת ידיים', [open(null, 10), open(null, 10)], reps(10))]))

    await waitFor(() => expect(readRunningSetClock()).toBeNull())
  })

  it('goes back to the clock from the header stopwatch', async () => {
    await saveWorkout(
      activeWith([
        exercise('עמידת ידיים', [open(null, 120), open(null, 120)], seconds(120)),
        exercise('סקוואט', [open(60, 10)]),
      ]),
    )
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    fireEvent.click(await screen.findByText('סט 2', { selector: '.set-title' }))
    await startClock()
    fireEvent.click(screen.getByText('הבא', { selector: 'ion-button' }))
    await screen.findByText('סקוואט', { selector: 'h1' })

    expect(screen.queryByRole('timer')).not.toBeInTheDocument()

    fireEvent.click(await ionElement('ion-button.set-clock-button'))

    expect(await screen.findByRole('timer')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'עמידת ידיים סט 2', pressed: false })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'עצירת שעון' }))

    expect(await screen.findByRole('button', { name: 'הפעלת שעון' })).toBeInTheDocument()
    expect(screen.getByText('סט 2', { selector: '.current-title' })).toBeInTheDocument()
  })

  it('announces when the set time is reached', async () => {
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await passTime(120_000)

    expect(screen.getByText('הגיע הזמן', { selector: 'span[role="status"]' })).toBeInTheDocument()
  })

  it('primes the sound again on the first tap after the app comes back', async () => {
    const user = setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    await setVisibility('hidden')
    await setVisibility('visible')
    const played = spyPlayed()
    await user.click(await screen.findByText('עמידת ידיים', { selector: 'h1' }))

    expect(played).toEqual([true])
  })

  it('keeps running when another exercise is un-skipped', async () => {
    await saveWorkout(
      activeWith([
        exercise('עמידת ידיים', [open(null, 120)], seconds(120)),
        { ...exercise('סקוואט', [open(60, 10)]), skipped: true },
      ]),
    )
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await startClock()
    fireEvent.click(screen.getByText('הבא', { selector: 'ion-button' }))
    fireEvent.click(await cardButton('בטל דילוג'))
    await cardButton('דלג')

    expect(readRunningSetClock()).not.toBeNull()
  })

  it('offers no clock on a skipped exercise', async () => {
    await saveWorkout(
      activeWith([
        { ...exercise('עמידת ידיים', [open(null, 120)], seconds(120)), skipped: true },
        exercise('סקוואט', [open(60, 10)]),
      ]),
    )
    setUp()
    renderAt('/tabs/timeline/workout/w1')

    await screen.findByText('סקוואט', { selector: 'h1' })
    fireEvent.click(screen.getByText('הקודם', { selector: 'ion-button' }))
    await screen.findByText('עמידת ידיים', { selector: 'h1' })

    expect(screen.queryByRole('button', { name: 'הפעלת שעון' })).not.toBeInTheDocument()
  })
})
