import { useMemo } from 'react'
import { useFinishedWorkouts, useHiddenFlat, useRoutines } from '../../data/hooks'
import { type FlatExercise, flatExercises, isHidden } from '../../domain/flatExercises'
import { HOUR_MS } from '../../domain/time'
import { useNow } from '../../hooks/useNow'

export type FlatEntry = FlatExercise & { hidden: boolean }

export function useFlatExercises(): FlatEntry[] | undefined {
  const routines = useRoutines()
  const workouts = useFinishedWorkouts()
  const hidden = useHiddenFlat()
  const now = useNow(HOUR_MS)
  const flat = useMemo(() => routines && workouts && flatExercises(routines, workouts, now), [routines, workouts, now])

  return flat && hidden && flat.map((entry) => ({ ...entry, hidden: isHidden(entry, hidden) }))
}
