import { screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { resetDb } from '../helpers/db'
import { openRest, passTime, press, setVisibility, spyPlayed, tickSet } from '../helpers/live'
import { currentPath, renderAt } from '../helpers/renderAt'
import { exercise, oct, open, seconds, workout } from '../helpers/workouts'

const phone = vi.hoisted(() => {
  const calls: string[] = []
  const answer = { result: 'set' }

  return {
    calls,
    answer,
    set: ({ ringsAt }: { ringsAt: number }) => {
      calls.push(`set ${new Date(ringsAt).toTimeString().slice(0, 8)}`)

      return Promise.resolve(answer)
    },
    clear: () => {
      calls.push('clear')

      return Promise.resolve()
    },
  }
})

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => phone,
}))

const SOUND_NEEDS_SCREEN = 'הצליל נשמע רק כשהמסך דולק והאפליקציה פתוחה'
const ALARM_OFF = 'המעורר לא פעיל. הצליל יישמע רק כשהאפליקציה פתוחה'
const SOUND_BUTTON = 'צליל כשהזמן נגמר'

const squatsThenHandstand = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [
    exercise('סקוואט', [open(60, 10), open(60, 10), open(60, 10)]),
    exercise('עמידת ידיים', [open(null, 90)], seconds(90)),
  ],
})

const handstands = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('עמידת ידיים', [open(null, 90), open(null, 90)], seconds(90))],
})

function openWorkout() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const page = renderAt('/tabs/timeline/workout/w1')

  return { user, page }
}

async function startSquatRest() {
  const { user, page } = openWorkout()

  await tickSet('סקוואט סט 1')
  await waitFor(() => expect(phone.calls.at(-1)).toBe('set 09:31:01'))
  phone.calls.length = 0

  return { user, page }
}

beforeEach(async () => {
  await resetDb()
  await saveWorkout(squatsThenHandstand)
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(oct(26, 9, 30))
  phone.answer.result = 'set'
  phone.calls.length = 0
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the phone alarm for a rest', () => {
  it('beeps on screen when the rest ends and takes the alarm away', async () => {
    const played = spyPlayed()
    await startSquatRest()

    await passTime(59_000)
    expect(phone.calls).toEqual([])

    await passTime(1_000)

    expect(played.at(-1)).toBe(false)
    await waitFor(() => expect(phone.calls).toEqual(['clear']))
  })

  it('stays set while the app is away, and is cleared on return after the end', async () => {
    await startSquatRest()

    await setVisibility('hidden')
    await passTime(10_000)
    expect(phone.calls).toEqual([])

    vi.setSystemTime(oct(26, 9, 35))
    await setVisibility('visible')

    await waitFor(() => expect(phone.calls).toEqual(['clear']))
  })

  it('moves with the rest', async () => {
    const { user } = await startSquatRest()
    await openRest(user)

    await press('הגדלת מנוחה')

    await waitFor(() => expect(phone.calls).toEqual(['set 09:31:16']))
  })

  it('is still set after the app was closed and opened mid-rest', async () => {
    const { page } = await startSquatRest()
    page.unmount()

    renderAt('/tabs/timeline')
    await screen.findByText('אימון בתהליך')

    expect(phone.calls).not.toContain('clear')
  })

  it('goes away when the sound is turned off and comes back when it is turned on', async () => {
    const { user } = await startSquatRest()
    await openRest(user)

    await press(SOUND_BUTTON)
    await waitFor(() => expect(phone.calls).toEqual(['clear']))

    await press(SOUND_BUTTON)
    await waitFor(() => expect(phone.calls).toEqual(['clear', 'set 09:31:01']))
    expect(screen.queryByText(SOUND_NEEDS_SCREEN)).not.toBeInTheDocument()
  })

  it('is never set while the sound is off', async () => {
    localStorage.setItem('rest-sound', 'off')
    const { user } = openWorkout()

    await tickSet('סקוואט סט 1')
    await openRest(user)

    expect(phone.calls.filter((call) => call.startsWith('set'))).toEqual([])
  })

  it('goes away with the workout', async () => {
    const { user } = await startSquatRest()

    await user.click(await screen.findByText('סיום', { selector: 'ion-button' }))
    await user.click(await screen.findByText('שמירה', { selector: 'ion-button' }))
    await waitFor(() => expect(currentPath()).toBe('/tabs/timeline/w1'))

    await waitFor(() => expect(phone.calls).toEqual(['clear']))
  })

  it('goes away for a set clock and comes back when the clock is stopped', async () => {
    await saveWorkout(handstands)
    openWorkout()
    await tickSet('עמידת ידיים סט 1')
    await waitFor(() => expect(phone.calls.at(-1)).toBe('set 09:31:01'))
    phone.calls.length = 0

    await press('הפעלת שעון')
    await waitFor(() => expect(phone.calls).toEqual(['clear']))

    await press('עצירת שעון')
    await waitFor(() => expect(phone.calls).toEqual(['clear', 'set 09:31:01']))
  })

  it('keeps saying the alarm is off after the permission was refused', async () => {
    phone.answer.result = 'refused'
    const { user } = openWorkout()

    await tickSet('סקוואט סט 1')
    await openRest(user)

    expect((await screen.findByText(ALARM_OFF)).closest('[role="status"]')).toBeInTheDocument()

    await passTime(10_000)

    expect(screen.getByText(ALARM_OFF)).toBeInTheDocument()
  })
})
