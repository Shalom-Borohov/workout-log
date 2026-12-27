import { useState } from 'react'
import type { Workout } from '../../domain/types'
import { itemIds } from '../../domain/workoutStructure'
import { returnToRest, useRunningSetClock } from '../../rest/setClock'
import type { NamedCell } from './useSetSelection'

export function useLiveSetClock(workout: Workout, active: boolean, shownItemId: string) {
  const running = useRunningSetClock()
  const [showRequest, setShowRequest] = useState(0)
  const clock = active && running !== null && running.workoutId === workout.id ? running : null
  const clockIndex = clock === null ? -1 : itemIds(workout).indexOf(clock.itemId)
  const shown = clock !== null && clock.itemId === shownItemId

  const shownCell: NamedCell | null = shown
    ? { exerciseName: clock.exerciseName, cell: { exercise: clock.exercise, set: clock.set } }
    : null

  return {
    clock: clockIndex === -1 ? null : clock,
    clockIndex,
    shownCell,
    showRequest,
    requestShow: () => setShowRequest((request) => request + 1),
    stopShown: () => {
      if (shown) {
        returnToRest()
      }
    },
  }
}
