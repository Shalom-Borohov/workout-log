import { useMemo } from 'react'
import { ArchivePage } from '../../components/ArchivePage'
import { useFinishedWorkouts, useRoutines } from '../../data/hooks'
import { lastDoneByRoutine } from '../../domain/lastDone'
import { MINUTE_MS } from '../../domain/time'
import { useNow } from '../../hooks/useNow'
import { ROUTINES_PATH } from '../../navigation/paths'
import { rowLine } from './rowLine'

export function RoutinesArchivePage() {
  const routines = useRoutines()
  const history = useFinishedWorkouts()
  const lastDone = useMemo(() => history && lastDoneByRoutine(history), [history])
  const now = useNow(MINUTE_MS)
  const archived = lastDone && routines?.filter((routine) => !routine.daily && routine.archived)

  return (
    <ArchivePage
      home={ROUTINES_PATH}
      archived={archived}
      label={(routine) => (
        <>
          <h2>{routine.name}</h2>
          <p>{rowLine(routine, lastDone?.get(routine.id), now)}</p>
        </>
      )}
    />
  )
}
