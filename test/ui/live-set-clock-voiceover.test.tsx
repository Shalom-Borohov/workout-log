import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { resetDb } from '../helpers/db'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, seconds, workout } from '../helpers/workouts'

const handstandsThenSquat = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [
    exercise('עמידת ידיים', [open(null, 120), open(null, 120)], seconds(120)),
    exercise('סקוואט', [open(60, 10)]),
  ],
})

async function passTime(milliseconds: number) {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds)
  })
}

const clockButton = (name: string) => screen.findByRole('button', { name })

const startClock = async () => fireEvent.click(await clockButton('הפעלת שעון'))

function clockStatus() {
  const [status, ...others] = Array.from(document.querySelectorAll<HTMLElement>('span[role="status"].visually-hidden'))

  expect(others).toEqual([])

  return status
}

async function expectSameStatusToAnnounce() {
  const status = clockStatus()

  expect(status).toBeEmptyDOMElement()

  await passTime(120_000)

  expect(clockStatus()).toBe(status)
  expect(status).toHaveTextContent('הגיע הזמן')
}

describe('set clock with VoiceOver', () => {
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

  it('announces the time while the clocked set is open', async () => {
    renderAt('/tabs/timeline/workout/w1')
    await startClock()

    await expectSameStatusToAnnounce()
  })

  it('announces the time while another exercise is open', async () => {
    renderAt('/tabs/timeline/workout/w1')
    await startClock()
    fireEvent.click(screen.getByText('הבא', { selector: 'ion-button' }))
    await screen.findByText('סקוואט', { selector: 'h1' })

    await expectSameStatusToAnnounce()
  })

  it('announces the time while another set of the same exercise is open', async () => {
    renderAt('/tabs/timeline/workout/w1')
    await startClock()
    fireEvent.click(await screen.findByText('סט 2', { selector: '.set-title' }))
    await screen.findByText('סט 2', { selector: '.current-title' })

    await expectSameStatusToAnnounce()
  })

  it('announces the time on another tab', async () => {
    const { unmount } = renderAt('/tabs/timeline/workout/w1')

    await startClock()
    unmount()
    renderAt('/tabs/routines')
    await screen.findByText('אין עדיין אימונים')

    await expectSameStatusToAnnounce()
  })

  it('keeps focus on the clock button when it starts and stops', async () => {
    renderAt('/tabs/timeline/workout/w1')
    const start = await clockButton('הפעלת שעון')

    start.focus()
    fireEvent.click(start)

    expect(document.activeElement).toBe(await clockButton('עצירת שעון'))

    fireEvent.click(await clockButton('עצירת שעון'))

    expect(document.activeElement).toBe(await clockButton('הפעלת שעון'))
  })
})
