import { IonButton, IonIcon } from '@ionic/react'
import { play, stop, stopwatch, stopwatchOutline } from 'ionicons/icons'
import { COMMON_COPY } from '../../copy/common'
import type { SetSpot } from '../../data/runningSetClock'
import { formatClock, LIST_SEPARATOR } from '../../domain/format'
import { SECOND_MS } from '../../domain/time'
import { useNow } from '../../hooks/useNow'
import { DOUBLE_TAP_IGNORED_MS, ignoreTapsFor } from '../../navigation/tapGuard'
import { returnToRest, type SetClockState, startSetClock, useRunningSetClock } from '../../rest/setClock'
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
      aria-label={reached ? `${LIVE_COPY.showClock}${LIST_SEPARATOR}${COMMON_COPY.clockReached}` : LIVE_COPY.showClock}
      onClick={onShow}
    >
      <IonIcon slot="icon-only" icon={clockIcon(reached)} aria-hidden="true" />
    </IonButton>
  )
}

export function ClockTime({ clock }: { clock: SetClockState }) {
  const now = useNow(SECOND_MS, clock.startedAt)

  return (
    <span role="timer" className={clock.reached ? 'set-clock-time set-clock-reached' : 'set-clock-time'}>
      <IonIcon icon={clockIcon(clock.reached)} aria-hidden="true" />
      <span className="visually-hidden">{LIVE_COPY.clock} </span>
      {formatClock(Math.max(now - clock.startedAt, 0))}
    </span>
  )
}

export function SetTimer({ spot }: { spot: SetSpot }) {
  const clock = useRunningSetClock()
  const running = isClockOn(clock, spot)

  function toggle() {
    ignoreTapsFor(DOUBLE_TAP_IGNORED_MS)

    if (running) {
      returnToRest()
    } else {
      startSetClock(spot)
    }
  }

  return (
    <div className={running ? 'set-clock set-clock-running' : 'set-clock'}>
      {running && <ClockTime clock={clock} />}
      <button
        type="button"
        className={running ? 'set-clock-stop' : 'set-clock-start'}
        aria-label={running ? LIVE_COPY.stopClock : LIVE_COPY.startClock}
        onClick={toggle}
      >
        <IonIcon icon={running ? stop : play} aria-hidden="true" />
      </button>
    </div>
  )
}
