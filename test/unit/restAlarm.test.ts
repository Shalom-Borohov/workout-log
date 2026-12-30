import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readLastError } from '../../src/data/lastError'
import { oct } from '../helpers/workouts'

const phone = vi.hoisted(() => ({
  native: true,
  set: vi.fn<(alarm: { ringsAt: number; title: string }) => Promise<{ result: 'set' | 'refused' }>>(),
  clear: vi.fn<() => Promise<void>>(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => phone.native },
  registerPlugin: () => phone,
}))

const NINE_THIRTY = oct(26, 9, 30)
const ONE_MINUTE = 60_000

async function launchApp() {
  vi.resetModules()

  return import('../../src/rest/restAlarm')
}

const settled = () => new Promise((resolve) => setTimeout(resolve))

beforeEach(() => {
  phone.native = true
  phone.set.mockReset().mockResolvedValue({ result: 'set' })
  phone.clear.mockReset().mockResolvedValue()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('rest alarm on the iPhone', () => {
  it('rings one second after the rest ends and says when it was due', async () => {
    const { setRestAlarm } = await launchApp()

    setRestAlarm(NINE_THIRTY)
    await settled()

    expect(phone.set.mock.calls).toEqual([[{ ringsAt: NINE_THIRTY + 1_000, title: 'המנוחה נגמרה · 09:30:00' }]])
  })

  it('ends on the last of several quick changes', async () => {
    const { setRestAlarm } = await launchApp()
    const permission = new EventTarget()
    phone.set.mockImplementationOnce(
      () => new Promise((resolve) => permission.addEventListener('answer', () => resolve({ result: 'set' }))),
    )

    setRestAlarm(NINE_THIRTY)
    await settled()
    setRestAlarm(NINE_THIRTY + 15_000)
    setRestAlarm(NINE_THIRTY + 30_000)
    setRestAlarm(NINE_THIRTY + 45_000)
    await settled()

    expect(phone.set).toHaveBeenCalledTimes(1)

    permission.dispatchEvent(new Event('answer'))
    await settled()

    expect(phone.set.mock.calls.map(([alarm]) => alarm.ringsAt)).toEqual([NINE_THIRTY + 1_000, NINE_THIRTY + 46_000])
  })

  it('clears an alarm left from before the app was closed', async () => {
    const { setRestAlarm } = await launchApp()

    setRestAlarm(null)
    await settled()

    expect(phone.clear).toHaveBeenCalledTimes(1)
  })

  it('notices on return that the permission was taken away mid-rest', async () => {
    const { isRestAlarmOff, setRestAlarm } = await launchApp()

    setRestAlarm(NINE_THIRTY)
    await settled()
    phone.set.mockResolvedValueOnce({ result: 'refused' })
    setRestAlarm(NINE_THIRTY)
    await settled()

    expect(isRestAlarmOff()).toBe(true)
  })

  it('tries again with the same time after the permission was refused', async () => {
    const { isRestAlarmOff, setRestAlarm } = await launchApp()
    phone.set.mockResolvedValueOnce({ result: 'refused' })

    setRestAlarm(NINE_THIRTY)
    await settled()

    expect(isRestAlarmOff()).toBe(true)

    setRestAlarm(NINE_THIRTY)
    await settled()

    expect(phone.set).toHaveBeenCalledTimes(2)
    expect(isRestAlarmOff()).toBe(false)
  })

  it('counts a failed alarm as off, records it, and still sets the next one', async () => {
    const { isRestAlarmOff, setRestAlarm } = await launchApp()
    phone.set.mockRejectedValueOnce(new Error('maximumLimitReached'))

    setRestAlarm(NINE_THIRTY)
    await settled()

    expect(isRestAlarmOff()).toBe(true)
    expect(readLastError()).toContain('Error')

    setRestAlarm(NINE_THIRTY + ONE_MINUTE)
    await settled()

    expect(phone.set).toHaveBeenCalledTimes(2)
    expect(isRestAlarmOff()).toBe(false)
  })
})

describe('rest alarm in the web app', () => {
  it('does nothing', async () => {
    phone.native = false
    const { isRestAlarmOff, setRestAlarm } = await launchApp()

    setRestAlarm(NINE_THIRTY)
    setRestAlarm(null)
    await settled()

    expect(phone.set).not.toHaveBeenCalled()
    expect(phone.clear).not.toHaveBeenCalled()
    expect(isRestAlarmOff()).toBe(false)
  })
})
