import { IonItem, IonLabel, IonList } from '@ionic/react'
import { useState } from 'react'
import { formatDay } from '../../domain/format'
import { summaryLine } from '../../domain/timeline'
import type { WorkoutRecord } from '../../domain/types'
import { ActivityModal } from './ActivityModal'
import { WorkoutTimeModal } from './WorkoutTimeModal'

const overview = (record: WorkoutRecord) => `${formatDay(record.startedAt)} · ${summaryLine(record)}`

export function WorkoutTimeRow({ record }: { record: WorkoutRecord }) {
  const [editing, setEditing] = useState(false)
  const close = () => setEditing(false)

  if (record.finishedAt === null) {
    return <p className="workout-overview">{overview(record)}</p>
  }

  return (
    <>
      <IonList inset>
        <IonItem button onClick={() => setEditing(true)}>
          <IonLabel className="workout-overview ion-text-wrap">{overview(record)}</IonLabel>
        </IonItem>
      </IonList>
      {record.kind === 'activity' ? (
        <ActivityModal isOpen={editing} activity={record} onClose={close} />
      ) : (
        <WorkoutTimeModal isOpen={editing} workout={record} onClose={close} />
      )}
    </>
  )
}
