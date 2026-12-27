import { IonButton, IonButtons, IonHeader, IonIcon, IonNote, IonProgressBar, IonTitle, IonToolbar } from '@ionic/react'
import { ellipsisHorizontal } from 'ionicons/icons'
import { ElapsedClock } from '../../components/ElapsedClock'
import { COMMON_COPY } from '../../copy/common'
import type { SetClockState } from '../../rest/setClock'
import { LIVE_COPY } from './copy'
import { RestButton, RestStepper, TimerRow } from './RestTimer'
import { useRestPeek } from './useRestPeek'
import type { RestTimer } from './useRestTimer'
import { ClockTime, SetClockButton } from './SetTimer'

interface LiveHeaderProps {
  title: string
  startedAt: number | null
  progress: { done: number; total: number }
  restTimer: RestTimer
  clock: SetClockState | null
  onShowClock: () => void
  onMenu: () => void
  onFinish: () => void
}

export function LiveHeader({ title, startedAt, progress, restTimer, clock, onShowClock, onMenu, onFinish }: LiveHeaderProps) {
  const peek = useRestPeek()
  const { rest } = restTimer

  return (
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonButton aria-label={COMMON_COPY.exerciseActions} onClick={onMenu}>
            <IonIcon slot="icon-only" icon={ellipsisHorizontal} aria-hidden="true" />
          </IonButton>
          {rest && <RestButton rest={rest} expanded={peek.peeking} onToggle={peek.toggle} />}
          {clock && <SetClockButton reached={clock.reached} onShow={onShowClock} />}
        </IonButtons>
        <IonTitle>
          <div className="live-title">{title}</div>
          {startedAt !== null && (
            <IonNote className="live-clock">
              <ElapsedClock startedAt={startedAt} />
            </IonNote>
          )}
        </IonTitle>
        <IonButtons slot="end">
          <IonButton strong onClick={onFinish}>
            {COMMON_COPY.done}
          </IonButton>
        </IonButtons>
      </IonToolbar>
      {peek.peeking && (rest || clock?.replacedRest) && (
        <TimerRow
          sound={restTimer.sound}
          showSoundNote={peek.showSoundNote}
          onToggleSound={() => {
            restTimer.toggleSound()
            if (!restTimer.sound) {
              peek.announceSound()
            }
          }}
        >
          {clock ? (
            <ClockTime key={clock.startedAt} clock={clock} />
          ) : (
            rest && <RestStepper rest={rest} seconds={restTimer.seconds} onAdjust={restTimer.adjust} />
          )}
        </TimerRow>
      )}
      <IonProgressBar
        className="live-progress"
        aria-label={LIVE_COPY.workoutProgress}
        value={progress.total === 0 ? 0 : progress.done / progress.total}
      />
    </IonHeader>
  )
}
