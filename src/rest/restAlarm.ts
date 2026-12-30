import { Capacitor, registerPlugin } from '@capacitor/core'
import { useSyncExternalStore } from 'react'
import { COMMON_COPY } from '../copy/common'
import { recordLastError } from '../data/lastError'
import { formatTimeWithSeconds, LIST_SEPARATOR } from '../domain/format'
import { SECOND_MS } from '../domain/time'

interface RestAlarmPlugin {
  set(alarm: { ringsAt: number; title: string }): Promise<{ result: 'set' | 'refused' }>
  clear(): Promise<void>
}

export const IS_IPHONE_APP = Capacitor.isNativePlatform()

const PLUGIN_NAME = 'RestAlarm'
const TIME_FOR_THE_APP_TO_BEEP_FIRST_MS = SECOND_MS

const phoneAlarm = registerPlugin<RestAlarmPlugin>(PLUGIN_NAME)

let wantedEnd: number | null = null
let off = false
let lastCall = Promise.resolve()
const listeners = new Set<() => void>()

function publishOff(next: boolean) {
  off = next
  listeners.forEach((listener) => listener())
}

async function send(endsAt: number | null) {
  if (endsAt !== wantedEnd) {
    return
  }

  try {
    if (endsAt === null) {
      await phoneAlarm.clear()

      return
    }
    const { result } = await phoneAlarm.set({
      ringsAt: endsAt + TIME_FOR_THE_APP_TO_BEEP_FIRST_MS,
      title: [COMMON_COPY.restOver, formatTimeWithSeconds(endsAt)].join(LIST_SEPARATOR),
    })

    publishOff(result === 'refused')
  } catch (error) {
    recordLastError(error)
    publishOff(endsAt !== null)
  }
}

export function setRestAlarm(endsAt: number | null) {
  if (!IS_IPHONE_APP) {
    return
  }
  wantedEnd = endsAt
  lastCall = lastCall.then(() => send(endsAt))
}

export const isRestAlarmOff = () => off

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => listeners.delete(listener)
}

export const useRestAlarmOff = () => useSyncExternalStore(subscribe, isRestAlarmOff)
