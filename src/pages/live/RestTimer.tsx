import { IonButton, IonIcon, IonToolbar } from '@ionic/react'
import { add, remove, timer, timerOutline, volumeHighOutline, volumeMuteOutline } from 'ionicons/icons'
import type { ReactNode } from 'react'
import { COMMON_COPY } from '../../copy/common'
import { formatClock } from '../../domain/format'
import { MIN_REST_SECONDS } from '../../domain/rest'
import { SECOND_MS } from '../../domain/time'
import { useNow } from '../../hooks/useNow'
import { LIVE_COPY } from './copy'
import type { Rest } from '../../rest/restClock'
import './controls.css'

interface RestButtonProps {
  rest: Rest
  expanded: boolean
  onToggle: () => void
}

export function RestButton({ rest, expanded, onToggle }: RestButtonProps) {
  return (
    <IonButton
      className={rest.ended ? 'rest-button rest-ended' : 'rest-button'}
      aria-label={rest.ended ? LIVE_COPY.restOver : COMMON_COPY.rest}
      aria-expanded={expanded ? 'true' : 'false'}
      onClick={onToggle}
    >
      <IonIcon slot="icon-only" icon={rest.ended ? timer : timerOutline} aria-hidden="true" />
    </IonButton>
  )
}

interface RestStepperProps {
  rest: Rest
  seconds: number
  onAdjust: (direction: 1 | -1) => void
}

interface TimerRowProps {
  sound: boolean
  showSoundNote: boolean
  onToggleSound: () => void
  children: ReactNode
}

function RestLeft({ rest }: { rest: Rest }) {
  const now = useNow(SECOND_MS, rest.endsAt)
  const secondsLeft = Math.ceil(Math.max(rest.endsAt - now, 0) / SECOND_MS)

  return (
    <span role="timer" className={rest.ended ? 'rest-left rest-ended' : 'rest-left'}>
      {formatClock(secondsLeft * SECOND_MS)}
    </span>
  )
}

export function RestStepper({ rest, seconds, onAdjust }: RestStepperProps) {
  return (
    <div className="stepper rest-stepper">
      <button
        type="button"
        className="stepper-button"
        aria-label={COMMON_COPY.decrease(COMMON_COPY.rest)}
        disabled={seconds <= MIN_REST_SECONDS}
        onClick={() => onAdjust(-1)}
      >
        <IonIcon icon={remove} aria-hidden="true" />
      </button>
      <RestLeft key={rest.endsAt} rest={rest} />
      <button
        type="button"
        className="stepper-button"
        aria-label={COMMON_COPY.increase(COMMON_COPY.rest)}
        onClick={() => onAdjust(1)}
      >
        <IonIcon icon={add} aria-hidden="true" />
      </button>
    </div>
  )
}

export function TimerRow({ sound, showSoundNote, onToggleSound, children }: TimerRowProps) {
  return (
    <IonToolbar className="rest-row">
      <div className="rest-controls">
        <button
          type="button"
          className="stepper-button"
          aria-label={LIVE_COPY.restSound}
          aria-pressed={sound}
          onClick={onToggleSound}
        >
          <IonIcon icon={sound ? volumeHighOutline : volumeMuteOutline} aria-hidden="true" />
        </button>
        {children}
      </div>
      {sound && showSoundNote && <p className="rest-note">{LIVE_COPY.restSoundNeedsScreen}</p>}
    </IonToolbar>
  )
}
