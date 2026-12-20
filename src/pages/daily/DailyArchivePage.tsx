import { ArchivePage } from '../../components/ArchivePage'
import { useRoutines } from '../../data/hooks'
import { drillsLine } from '../../domain/daily'
import { DAILY_PATH } from '../../navigation/paths'
import { DrillName } from './DrillName'
import './daily.css'

export function DailyArchivePage() {
  const archived = useRoutines()?.filter((routine) => routine.daily && routine.archived)

  return (
    <ArchivePage
      home={DAILY_PATH}
      archived={archived}
      label={(routine) => (
        <>
          <DrillName routine={routine} />
          <p>{drillsLine(routine)}</p>
        </>
      )}
    />
  )
}
