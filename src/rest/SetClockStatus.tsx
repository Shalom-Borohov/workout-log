import { COMMON_COPY } from '../copy/common'
import { useRunningSetClock } from './setClock'

export function SetClockStatus() {
  const clock = useRunningSetClock()

  return (
    <span role="status" className="visually-hidden">
      {clock?.reached && COMMON_COPY.clockReached}
    </span>
  )
}
