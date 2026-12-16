import type { Workout } from '../../domain/types'
import { itemIds } from '../../domain/workoutStructure'
import { stopSetClock, useRunningSetClock } from '../../rest/setClock'
import type { NamedCell } from './useSetSelection'

export function useLiveSetClock(workout: Workout, active: boolean, shownItemId: string) {
  const running = useRunningSetClock()
  const clock = active && running !== null && running.workoutId === workout.id ? running : null
  const clockIndex = clock === null ? -1 : itemIds(workout).indexOf(clock.itemId)
  const shown = clock !== null && clock.itemId === shownItemId

  const shownCell: NamedCell | null = shown
    ? { exerciseName: clock.exerciseName, cell: { exercise: clock.exercise, set: clock.set } }
    : null

  return {
    reached: clock === null || clockIndex === -1 ? null : clock.reached,
    clockIndex,
    shownCell,
    stopShown: () => {
      if (shown) {
        stopSetClock()
      }
    },
  }
}
