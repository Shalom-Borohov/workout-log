import { IonButton, IonButtons, IonContent, IonHeader, IonList, IonTitle, IonToolbar } from '@ionic/react'
import { useState } from 'react'
import { NamedModal } from '../../components/NamedModal'
import { COMMON_COPY } from '../../copy/common'
import { saveRecord } from '../../data/repo'
import { pastTimeProblems } from '../../domain/pastTime'
import { MINUTE_MS } from '../../domain/time'
import type { Workout } from '../../domain/types'
import { useNow } from '../../hooks/useNow'
import { useSave } from '../../hooks/useSave'
import { TIMELINE_COPY } from './copy'
import { PastTimeItems, PastTimeNotes } from './PastTimeFields'
import { pastTimeOf, readPastTime } from './pastTimeForm'

interface FormProps {
  workout: Workout
  onClose: () => void
}

function WorkoutTimeForm({ workout, onClose }: FormProps) {
  const now = useNow(MINUTE_MS)
  const { save } = useSave()
  const [stored] = useState(() => pastTimeOf(workout))
  const [pastTime, setPastTime] = useState(stored)

  const typed = readPastTime(pastTime)
  const startKept = pastTime.date === stored.date && pastTime.time === stored.time
  const startedAt = startKept ? workout.startedAt : typed.startedAt
  const problems = pastTimeProblems(startedAt, typed.minutes, now)

  async function saveTime() {
    if (await save(() => saveRecord({ ...workout, startedAt, finishedAt: startedAt + typed.minutes * MINUTE_MS }))) {
      onClose()
    }
  }

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onClose}>{COMMON_COPY.cancel}</IonButton>
          </IonButtons>
          <IonTitle>{TIMELINE_COPY.workoutTime}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong disabled={!problems.valid} onClick={() => void saveTime()}>
              {COMMON_COPY.save}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent color="light">
        <IonList inset>
          <PastTimeItems value={pastTime} now={now} onChange={setPastTime} />
        </IonList>
        <PastTimeNotes problems={problems} />
      </IonContent>
    </>
  )
}

export function WorkoutTimeModal({ isOpen, ...form }: FormProps & { isOpen: boolean }) {
  return (
    <NamedModal label={TIMELINE_COPY.workoutTime} isOpen={isOpen} onDidDismiss={form.onClose}>
      <WorkoutTimeForm {...form} />
    </NamedModal>
  )
}
