import { IonContent, IonItem, IonList, IonTextarea } from '@ionic/react'
import { type ReactNode, useState } from 'react'
import { DurationMinutesItem } from '../../components/DurationMinutesItem'
import { NamedModal } from '../../components/NamedModal'
import { FULL_SHEET } from '../../components/sheet'
import { COMMON_COPY } from '../../copy/common'
import { finishMinutes, isClockPastLimit } from '../../domain/pastTime'
import { MINUTE_MS } from '../../domain/time'
import type { Workout } from '../../domain/types'
import { LIVE_COPY } from './copy'
import { FinishStats } from './FinishStats'
import { useConfirmDelete } from '../../hooks/useConfirmDelete'
import { useNow } from '../../hooks/useNow'
import { SheetHeader } from './SheetHeader'

export type SheetMode = 'finish' | 'summary'

const sheetTitle = (mode: SheetMode) => (mode === 'finish' ? COMMON_COPY.workoutSummary : COMMON_COPY.summary)

type FinishFormProps = {
  mode: SheetMode
  workout: Workout
  lastLength: number
  onCancel: () => void
  onSave: (summary: string, minutes: number | null) => void
  onDelete: () => void
  children?: ReactNode
}

function DeleteRow({ onDelete }: { onDelete: () => void }) {
  const confirmDelete = useConfirmDelete()

  return (
    <IonList inset>
      <IonItem
        button
        detail={false}
        onClick={() =>
          confirmDelete({
            header: COMMON_COPY.deleteWorkoutQuestion,
            message: LIVE_COPY.deleteWorkoutMessage,
            onConfirm: onDelete,
          })
        }
      >
        <span className="finish-delete">{COMMON_COPY.deleteWorkout}</span>
      </IonItem>
    </IonList>
  )
}

function FinishForm({ mode, workout, lastLength, onCancel, onSave, onDelete, children }: FinishFormProps) {
  const [summary, setSummary] = useState(workout.summary)
  const [typed, setTyped] = useState<string | null>(null)
  const duration = typed ?? String(lastLength)
  const now = useNow(MINUTE_MS)
  const showDuration = mode === 'finish' && isClockPastLimit(workout.startedAt, now)

  return (
    <>
      <SheetHeader
        title={sheetTitle(mode)}
        onCancel={onCancel}
        onSave={() => onSave(summary.trim(), showDuration ? finishMinutes(duration, lastLength) : null)}
      />
      <IonContent>
        {mode === 'finish' && <FinishStats workout={workout} now={now} showMinutes={!showDuration} />}
        <IonList inset>
          {showDuration && <DurationMinutesItem value={duration} placeholder={String(lastLength)} onChange={setTyped} />}
          <IonItem>
            <IonTextarea
              aria-label={COMMON_COPY.workoutSummary}
              placeholder={LIVE_COPY.summaryPlaceholder}
              autoGrow
              rows={3}
              value={summary}
              onIonInput={(event) => typeof event.detail.value === 'string' && setSummary(event.detail.value)}
            />
          </IonItem>
        </IonList>
        {mode === 'finish' && children}
        {mode === 'finish' && <DeleteRow onDelete={onDelete} />}
      </IonContent>
    </>
  )
}

type FinishSheetProps = Omit<FinishFormProps, 'mode'> & { mode: SheetMode | null }

export function FinishSheet({ mode, ...form }: FinishSheetProps) {
  const [shown, setShown] = useState<SheetMode>('finish')

  if (mode !== null && mode !== shown) {
    setShown(mode)
  }

  return (
    <NamedModal label={sheetTitle(shown)} isOpen={mode !== null} onDidDismiss={form.onCancel} {...FULL_SHEET}>
      <FinishForm mode={shown} {...form} />
    </NamedModal>
  )
}
