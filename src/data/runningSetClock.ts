import { isNumber, isObject, isString } from './guards'
import { isRunningRest, type RunningRest } from './runningRest'

const RUNNING_SET_CLOCK_KEY = 'workout-log:running-set-clock'

export interface SetSpot {
  workoutId: string
  itemId: string
  exerciseName: string
  exercise: number
  set: number
}

export interface RunningSetClock extends SetSpot {
  startedAt: number
  replacedRest?: RunningRest
}

const isRunningSetClock = (value: unknown): value is RunningSetClock =>
  isObject(value) &&
  isString(value.workoutId) &&
  isString(value.itemId) &&
  isString(value.exerciseName) &&
  isNumber(value.exercise) &&
  isNumber(value.set) &&
  isNumber(value.startedAt) &&
  (value.replacedRest === undefined || isRunningRest(value.replacedRest))

export function readRunningSetClock(): RunningSetClock | null {
  const saved = localStorage.getItem(RUNNING_SET_CLOCK_KEY)

  if (saved === null) {
    return null
  }
  const parsed: unknown = JSON.parse(saved)

  return isRunningSetClock(parsed) ? parsed : null
}

export function saveRunningSetClock(clock: RunningSetClock) {
  localStorage.setItem(RUNNING_SET_CLOCK_KEY, JSON.stringify(clock))
}

export function clearRunningSetClock() {
  localStorage.removeItem(RUNNING_SET_CLOCK_KEY)
}
