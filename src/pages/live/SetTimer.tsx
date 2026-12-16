import { IonButton, IonIcon } from '@ionic/react'
import { play, stop, stopwatch, stopwatchOutline } from 'ionicons/icons'
import type { SetSpot } from '../../data/runningSetClock'
import { formatClock, LIST_SEPARATOR } from '../../domain/format'
import { SECOND_MS } from '../../domain/time'
import { useNow } from '../../hooks/useNow'
import { type SetClockState, startSetClock, stopSetClock, useRunningSetClock } from '../../rest/setClock'
import { LIVE_COPY } from './copy'
import './controls.css'

const isClockOn = (clock: SetClockState | null, spot: SetSpot): clock is SetClockState =>
  clock !== null &&
  clock.workoutId === spot.workoutId &&
  clock.itemId === spot.itemId &&
  clock.exerciseName === spot.exerciseName &&
  clock.exercise === spot.exercise &&
  clock.set === spot.set

const clockIcon = (reached: boolean) => (reached ? stopwatch : stopwatchOutline)

export function SetClockButton({ reached, onShow }: { reached: boolean; onShow: () => void }) {
  return (
    <IonButton
      className={reached ? 'set-clock-button set-clock-reached' : 'set-clock-button'}
      aria-label={reached ? `${LIVE_COPY.showClock}${LIST_SEPARATOR}${LIVE_COPY.clockReached}` : LIVE_COPY.showClock}
      onClick={onShow}
    >
      <IonIcon slot="icon-only" icon={clockIcon(reached)} aria-hidden="true" />
    </IonButton>
  )
}

function ClockTime({ clock }: { clock: SetClockState }) {
  const now = useNow(SECOND_MS)

  return (
    <>
      <span role="timer" className={clock.reached ? 'set-clock-time set-clock-reached' : 'set-clock-time'}>
        <IonIcon icon={clockIcon(clock.reached)} aria-hidden="true" />
        {formatClock(Math.max(now - clock.startedAt, 0))}
      </span>
      <span role="status" className="visually-hidden">
        {clock.reached && LIVE_COPY.clockReached}
      </span>
    </>
  )
}

export function SetTimer({ spot }: { spot: SetSpot }) {
  const clock = useRunningSetClock()

  if (!isClockOn(clock, spot)) {
    return (
      <button type="button" className="set-clock-start" aria-label={LIVE_COPY.startClock} onClick={() => startSetClock(spot)}>
        <IonIcon icon={play} aria-hidden="true" />
      </button>
    )
  }

  return (
    <div className="set-clock">
      <ClockTime clock={clock} />
      <button type="button" className="set-clock-stop" aria-label={LIVE_COPY.stopClock} onClick={stopSetClock}>
        <IonIcon icon={stop} aria-hidden="true" />
      </button>
    </div>
  )
}
