import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { readRunningRest } from '../../src/data/runningRest'
import { readRunningSetClock } from '../../src/data/runningSetClock'
import { resetDb } from '../helpers/db'
import { cardButton, chooseFromMenu, openRest, restButton, spyPlayed } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, reps, seconds, workout } from '../helpers/workouts'

const handstandSets = [open(null, 90), open(null, 90), open(null, 90)]

const handstandsThenSquat = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('עמידת ידיים', handstandSets, seconds(90)), exercise('סקוואט', [open(60, 10)])],
})

async function passTime(milliseconds: number) {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds)
  })
}

const tapButton = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }))

const tick = async (name: string) => fireEvent.click(await screen.findByRole('button', { name, pressed: false }))

const restRow = () => document.querySelector('.rest-row')

const rowTimer = () => document.querySelector('.rest-row [role="timer"]')

async function startRest() {
  await tick('עמידת ידיים סט 1')
  await waitFor(() => expect(restButton()).not.toBeNull())
}

async function openWorkoutWithRestRow() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const page = renderAt('/tabs/timeline/workout/w1')

  await startRest()
  await openRest(user)
  await waitFor(() => expect(rowTimer()).toHaveTextContent('1:00'))

  return page
}

describe('set clock and the rest it replaces', () => {
  beforeEach(async () => {
    await resetDb()
    await saveWorkout(handstandsThenSquat)
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(oct(26, 9, 30))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  describe('with the rest row open', () => {
    it('keeps the row in place through ▶, ■ and ✓, with the clock in the middle', async () => {
      await openWorkoutWithRestRow()
      const row = restRow()

      expect(screen.getByRole('button', { name: 'הקטנת מנוחה' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'הגדלת מנוחה' })).toBeInTheDocument()

      await tapButton('הפעלת שעון')
      await passTime(5_000)

      expect(row).toBeInTheDocument()
      expect(rowTimer()).toHaveTextContent('0:05')
      expect(rowTimer()).not.toHaveClass('set-clock-reached')
      expect(screen.getByRole('button', { name: 'צליל כשהזמן נגמר' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'הקטנת מנוחה' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'הגדלת מנוחה' })).not.toBeInTheDocument()

      await tapButton('עצירת שעון')

      expect(row).toBeInTheDocument()
      expect(rowTimer()).toHaveTextContent('0:55')

      await tapButton('הפעלת שעון')
      await tick('עמידת ידיים סט 2')

      expect(row).toBeInTheDocument()
      expect(rowTimer()).toHaveTextContent('1:00')
    })

    it('names the clock for VoiceOver, so it is not taken for the rest', async () => {
      await openWorkoutWithRestRow()

      expect(rowTimer()).not.toHaveTextContent('שעון')

      await tapButton('הפעלת שעון')

      expect(rowTimer()).toHaveTextContent('שעון 0:00')
    })

    it('turns the time in the row green once it is reached', async () => {
      await openWorkoutWithRestRow()
      await tapButton('הפעלת שעון')
      await passTime(90_000)

      expect(rowTimer()).toHaveTextContent('1:30')
      expect(rowTimer()).toHaveClass('set-clock-reached')
    })

    it('silences the clock with the sound button in the row', async () => {
      await openWorkoutWithRestRow()
      await tapButton('הפעלת שעון')
      fireEvent.click(screen.getByRole('button', { name: 'צליל כשהזמן נגמר', pressed: true }))
      const played = spyPlayed()
      await passTime(90_000)

      expect(rowTimer()).toHaveClass('set-clock-reached')
      expect(played).toEqual([])
    })

    it('brings back a rest that still has time left, and rings at its end', async () => {
      await openWorkoutWithRestRow()
      await passTime(20_000)
      await tapButton('הפעלת שעון')
      await passTime(10_000)
      await tapButton('עצירת שעון')

      expect(rowTimer()).toHaveTextContent('0:30')
      expect(restButton()).not.toBeNull()

      const played = spyPlayed()
      await passTime(30_000)

      expect(played).toEqual([false])
      expect(rowTimer()).toHaveClass('rest-ended')
    })

    it('shows the same second in the row and on the set, also after another set was opened', async () => {
      await openWorkoutWithRestRow()
      await tapButton('הפעלת שעון')
      await passTime(1_500)
      fireEvent.click(await screen.findByText('סט 3', { selector: '.set-title' }))
      fireEvent.click(await screen.findByText('סט 2', { selector: '.set-title' }))
      const clock = readRunningSetClock()

      if (clock === null) {
        throw new Error('the clock stopped')
      }
      await passTime(clock.startedAt + 5_050 - Date.now())

      expect(rowTimer()).toHaveTextContent('0:05')
      expect(document.querySelector('.set-clock [role="timer"]')).toHaveTextContent('0:05')
    })

    it('reads 0:00 the moment a rest brought back mid-second ends', async () => {
      await openWorkoutWithRestRow()
      await passTime(20_400)
      await tapButton('הפעלת שעון')
      await tapButton('עצירת שעון')
      const rest = readRunningRest()

      if (rest === null) {
        throw new Error('the rest did not come back')
      }
      await passTime(rest.endsAt - Date.now() + 50)

      expect(rowTimer()).toHaveClass('rest-ended')
      expect(rowTimer()).toHaveTextContent('0:00')
    })

    it('brings back a rest that ran out meanwhile as a silent green 0:00', async () => {
      await openWorkoutWithRestRow()
      await tapButton('הפעלת שעון')
      const played = spyPlayed()
      await passTime(70_000)
      await tapButton('עצירת שעון')
      await passTime(5_000)

      expect(played).toEqual([])
      expect(rowTimer()).toHaveTextContent('0:00')
      expect(rowTimer()).toHaveClass('rest-ended')
    })

    it('brings the rest back after the clock moved to another set', async () => {
      await openWorkoutWithRestRow()
      await tapButton('הפעלת שעון')
      fireEvent.click(await screen.findByText('סט 3', { selector: '.set-title' }))
      await tapButton('הפעלת שעון')
      await passTime(10_000)
      await tapButton('עצירת שעון')

      expect(rowTimer()).toHaveTextContent('0:50')
    })

    it('brings the rest back after a reload', async () => {
      const { unmount } = await openWorkoutWithRestRow()

      await tapButton('הפעלת שעון')
      unmount()
      await passTime(10_000)
      renderAt('/tabs/timeline/workout/w1')
      await tapButton('עצירת שעון')

      expect(rowTimer()).toHaveTextContent('0:50')
    })

    it.each([
      ['a skip', async () => fireEvent.click(await cardButton('דלג על שאר הסטים'))],
      ['a duplicated set', () => chooseFromMenu('שכפול סט 2')],
      ['a deleted set', () => chooseFromMenu('מחיקת סט 2')],
      [
        'a switch to reps',
        () =>
          saveWorkout({
            ...handstandsThenSquat,
            sections: [{ name: '', items: [{ id: 'reps', exercises: [exercise('עמידת ידיים', handstandSets, reps(10))] }] }],
          }),
      ],
    ])('brings the rest back after %s', async (_name, endClock) => {
      await openWorkoutWithRestRow()
      await tapButton('הפעלת שעון')

      expect(readRunningRest()).toBeNull()

      await endClock()

      await waitFor(() => expect(readRunningSetClock()).toBeNull())
      await waitFor(() => expect(restButton()).not.toBeNull())
      expect(readRunningRest()).not.toBeNull()
    })
  })

  it('leaves no rest behind when the workout ends while the clock runs', async () => {
    renderAt('/tabs/timeline/workout/w1')
    await startRest()
    await tapButton('הפעלת שעון')
    await saveWorkout({ ...handstandsThenSquat, finishedAt: oct(26, 11) })

    await waitFor(() => expect(readRunningSetClock()).toBeNull())
    await passTime(1_000)

    expect(readRunningRest()).toBeNull()
  })

  it('opens no row for a clock that replaced no rest, even when the row was left open', async () => {
    const page = await openWorkoutWithRestRow()

    page.unmount()
    localStorage.removeItem('running-rest')
    renderAt('/tabs/timeline/workout/w1')
    await tapButton('הפעלת שעון')

    expect(await screen.findByRole('timer')).toBeInTheDocument()
    expect(restRow()).toBeNull()
  })

  it('shows ⏱ again after ■ and keeps a hidden row hidden', async () => {
    renderAt('/tabs/timeline/workout/w1')
    await startRest()
    await tapButton('הפעלת שעון')

    expect(restButton()).toBeNull()
    expect(restRow()).toBeNull()

    await tapButton('עצירת שעון')

    expect(restButton()).not.toBeNull()
    expect(restRow()).toBeNull()
  })
})
