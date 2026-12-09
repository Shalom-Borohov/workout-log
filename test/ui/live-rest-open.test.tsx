import { act, cleanup, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { timer } from 'ionicons/icons'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { iconOf } from '../helpers/icons'
import { ionElement } from '../helpers/ionic'
import { openRest, tickSquat as tick } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, workout } from '../helpers/workouts'

const squats = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [open(60, 10), open(60, 10), open(60, 10)])],
})

async function startLive() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  await saveWorkout(squats)
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  renderAt('/tabs/timeline/workout/w1')

  return user
}

const SOUND_NOTE = 'הצליל נשמע רק כשהמסך דולק והאפליקציה פתוחה'

const expandedOf =(button: Element) =>
  button.getAttribute('aria-expanded') ?? button.shadowRoot?.querySelector('button')?.getAttribute('aria-expanded')

const wait = (milliseconds: number) =>
  act(async () => {
    vi.advanceTimersByTime(milliseconds)
  })

beforeEach(async () => {
  await resetDb()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('rest row set to stay open', () => {
  freezeDate(oct(26, 9, 30))

  beforeEach(() => {
    localStorage.setItem('workout-log:rest-open', 'on')
  })

  it('opens the rest row on a tick and keeps it open', async () => {
    const user = await startLive()

    await tick(user, 1)

    expect(screen.getByRole('timer')).toHaveTextContent('1:00')

    await wait(6_000)

    expect(screen.getByRole('timer')).toHaveTextContent('0:54')
  })

  it('hides the rest row on ⏱ until the next tick, and says whether it is shown', async () => {
    const user = await startLive()

    await tick(user, 1)
    expect(expandedOf(await ionElement('ion-button.rest-button'))).toBe('true')

    await openRest(user)

    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(expandedOf(await ionElement('ion-button.rest-button'))).toBe('false')

    await wait(6_000)
    await tick(user, 2)

    expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  })

  it('shows a rest that was already running when the app reloads', async () => {
    const user = await startLive()

    await tick(user, 1)
    cleanup()
    renderAt('/tabs/timeline/workout/w1')

    expect(await screen.findByRole('timer')).toHaveTextContent('1:00')
  })

  it('stays at 0:00, marked as over, once the rest ends', async () => {
    const user = await startLive()

    await tick(user, 1)
    await wait(60_000)

    expect(screen.getByRole('timer')).toHaveTextContent('0:00')
    expect(screen.getByRole('timer')).toHaveClass('rest-ended')
    expect(iconOf(await ionElement('ion-button.rest-button'))).toBe(timer)
  })

  it('says the sound needs the screen on only for a moment after the sound is turned on', async () => {
    const user = await startLive()

    await tick(user, 1)

    expect(screen.queryByText(SOUND_NOTE)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'צליל בסוף המנוחה', pressed: true }))
    await user.click(screen.getByRole('button', { name: 'צליל בסוף המנוחה', pressed: false }))

    expect(screen.getByText(SOUND_NOTE)).toBeInTheDocument()

    await wait(6_000)

    expect(screen.queryByText(SOUND_NOTE)).not.toBeInTheDocument()
    expect(screen.getByRole('timer')).toBeInTheDocument()
  })

  it('shows ⏱ again when tapped while hidden', async () => {
    const user = await startLive()

    await tick(user, 1)
    await openRest(user)
    await openRest(user)

    expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  })
})

describe('rest row left hidden', () => {
  freezeDate(oct(26, 9, 30))

  it('closes the rest row 5 seconds after the last change, with the sound line', async () => {
    const user = await startLive()

    await tick(user, 1)

    expect(screen.queryByRole('timer')).not.toBeInTheDocument()

    await openRest(user)

    expect(screen.getByText(SOUND_NOTE)).toBeInTheDocument()

    await wait(4_000)
    await user.click(screen.getByRole('button', { name: 'הגדלת מנוחה' }))
    await wait(4_000)

    expect(screen.getByRole('timer')).toBeInTheDocument()

    await wait(1_500)

    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  })
})
