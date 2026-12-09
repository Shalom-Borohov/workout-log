import { IonButton, IonButtons, IonHeader, IonIcon, IonNote, IonProgressBar, IonTitle, IonToolbar } from '@ionic/react'
import { ellipsisHorizontal } from 'ionicons/icons'
import { ElapsedClock } from '../../components/ElapsedClock'
import { COMMON_COPY } from '../../copy/common'
import { LIVE_COPY } from './copy'
import { RestButton, RestRow } from './RestTimer'
import { useRestPeek } from './useRestPeek'
import type { RestTimer } from './useRestTimer'

interface LiveHeaderProps {
  title: string
  startedAt: number | null
  progress: { done: number; total: number }
  restTimer: RestTimer
  onMenu: () => void
  onFinish: () => void
}

export function LiveHeader({ title, startedAt, progress, restTimer, onMenu, onFinish }: LiveHeaderProps) {
  const peek = useRestPeek(restTimer.startCount)
  const { rest } = restTimer

  return (
    <IonHeader>
      <IonToolbar>
        <IonButtons slot="start">
          <IonButton aria-label={COMMON_COPY.exerciseActions} onClick={onMenu}>
            <IonIcon slot="icon-only" icon={ellipsisHorizontal} aria-hidden="true" />
          </IonButton>
          {rest && <RestButton rest={rest} expanded={peek.peeking} onToggle={peek.toggle} />}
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
      {rest && peek.peeking && (
        <RestRow
          rest={rest}
          seconds={restTimer.seconds}
          sound={restTimer.sound}
          showSoundNote={peek.showSoundNote}
          onAdjust={(direction) => {
            restTimer.adjust(direction)
            peek.keep()
          }}
          onToggleSound={() => {
            restTimer.toggleSound()
            if (restTimer.sound) {
              peek.keep()
            } else {
              peek.announceSound()
            }
          }}
        />
      )}
      <IonProgressBar
        className="live-progress"
        aria-label={LIVE_COPY.workoutProgress}
        value={progress.total === 0 ? 0 : progress.done / progress.total}
      />
    </IonHeader>
  )
}
