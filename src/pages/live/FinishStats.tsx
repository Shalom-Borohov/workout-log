import { useMemo } from 'react'
import { WorkoutStats } from '../../components/WorkoutStats'
import { useFinishedWorkouts } from '../../data/hooks'
import { setsLabel } from '../../domain/format'
import { changesOf } from '../../domain/progress'
import { summarize, summaryLine } from '../../domain/timeline'
import type { Workout } from '../../domain/types'

interface FinishStatsProps {
  workout: Workout
  now: number
  showMinutes: boolean
}

export function FinishStats({ workout, now, showMinutes }: FinishStatsProps) {
  const history = useFinishedWorkouts()
  const finishedCopy = useMemo(() => ({ ...workout, finishedAt: now }), [workout, now])

  const changes = useMemo(
    () => (history ? changesOf([...history.filter((record) => record.id !== workout.id), finishedCopy], workout.id) : []),
    [history, finishedCopy, workout.id],
  )

  const line = showMinutes ? summaryLine(finishedCopy) : setsLabel(summarize(finishedCopy).doneSets)

  return (
    <p className="finish-stats">
      <WorkoutStats line={line} changes={changes} />
    </p>
  )
}
