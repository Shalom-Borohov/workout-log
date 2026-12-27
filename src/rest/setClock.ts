import { useEffect, useSyncExternalStore } from 'react'
import { useActiveWorkout } from '../data/hooks'
import { readRestSound } from '../data/restSettings'
import { readRunningRest } from '../data/runningRest'
import {
  clearRunningSetClock,
  readRunningSetClock,
  type RunningSetClock,
  saveRunningSetClock,
  type SetSpot,
} from '../data/runningSetClock'
import { SECOND_MS } from '../domain/time'
import type { SetLog, Workout } from '../domain/types'
import { currentIndex, isClockable } from '../domain/workoutEdits'
import { locateItem } from '../domain/workoutStructure'
import { useWakeLock } from '../hooks/useWakeLock'
import { LATE_SOUND_MS, resumeRest, stopRest } from './restClock'
import { playRestSound, unlockRestSound } from './restSound'

export interface SetClockState extends RunningSetClock {
  reached: boolean
}

let clock: SetClockState | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

const sameClock = (before: SetClockState | null, after: SetClockState | null) =>
  before === after ||
  (before !== null && after !== null && before.startedAt === after.startedAt && before.reached === after.reached)

function publish(next: SetClockState | null) {
  if (sameClock(clock, next)) {
    return
  }
  clock = next
  listeners.forEach((listener) => listener())
}

export function startSetClock(spot: SetSpot) {
  const replacedRest = readRunningRest() ?? readRunningSetClock()?.replacedRest
  const running = { ...spot, startedAt: Date.now(), replacedRest }

  stopRest()

  if (readRestSound()) {
    unlockRestSound()
  }
  clearTimeout(timer)
  saveRunningSetClock(running)
  publish({ ...running, reached: false })
}

export function stopSetClock() {
  clearTimeout(timer)
  clearRunningSetClock()
  publish(null)
}

export function returnToRest() {
  const replacedRest = readRunningSetClock()?.replacedRest

  stopSetClock()

  if (replacedRest) {
    resumeRest(replacedRest)
  }
}

const hasSetsLeft = (workout: Workout | null, running: RunningSetClock) =>
  workout !== null && workout.id === running.workoutId && currentIndex(workout) !== null

function clockedSet(workout: Workout | null, running: RunningSetClock): SetLog | undefined {
  if (workout === null || workout.id !== running.workoutId) {
    return undefined
  }
  const clocked = locateItem(workout, running.itemId)?.item.exercises.at(running.exercise)

  if (clocked === undefined || clocked.name !== running.exerciseName) {
    return undefined
  }
  const set = clocked.sets.at(running.set)

  return isClockable(clocked, set) ? set : undefined
}

function syncSetClock(workout: Workout | null) {
  const running = readRunningSetClock()

  if (running === null) {
    publish(null)

    return
  }
  const set = clockedSet(workout, running)

  if (set === undefined) {
    if (hasSetsLeft(workout, running)) {
      returnToRest()
    } else {
      stopSetClock()
    }

    return
  }
  clearTimeout(timer)
  const reachedAt = running.startedAt + set.amount * SECOND_MS

  if (set.amount <= 0 || Date.now() >= reachedAt) {
    publish({ ...running, reached: set.amount > 0 })

    return
  }
  publish({ ...running, reached: false })
  timer = setTimeout(() => {
    if (readRestSound() && Date.now() - reachedAt < LATE_SOUND_MS) {
      playRestSound()
    }
    publish({ ...running, reached: true })
  }, reachedAt - Date.now())
}

function unlockSoundOnNextTap() {
  if (readRunningSetClock() !== null && readRestSound()) {
    document.addEventListener('pointerup', unlockRestSound, { once: true })
  }
}

export function SetClock() {
  const active = useActiveWorkout()
  const running = useRunningSetClock()
  const startedAt = running?.startedAt

  useWakeLock(running !== null && !running.reached)

  useEffect(() => {
    unlockSoundOnNextTap()

    return () => {
      document.removeEventListener('pointerup', unlockRestSound)
      clearTimeout(timer)
      publish(null)
    }
  }, [])

  useEffect(() => {
    if (active === undefined) {
      return
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        clearTimeout(timer)

        return
      }
      syncSetClock(active)
      unlockSoundOnNextTap()
    }

    syncSetClock(active)
    document.addEventListener('visibilitychange', onVisibility)

    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [active, startedAt])

  return null
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => listeners.delete(listener)
}

export const useRunningSetClock = () => useSyncExternalStore(subscribe, () => clock)
