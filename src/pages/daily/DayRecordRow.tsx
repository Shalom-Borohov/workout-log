import { IonItem, IonLabel } from '@ionic/react'
import { ElapsedClock } from '../../components/ElapsedClock'
import { COMMON_COPY } from '../../copy/common'
import { FORMAT_COPY } from '../../copy/format'
import { recordName } from '../../domain/activities'
import { formatTime, LIST_SEPARATOR } from '../../domain/format'
import { summarize } from '../../domain/timeline'
import type { WorkoutRecord } from '../../domain/types'

export function DayRecordRow({ record, onOpen }: { record: WorkoutRecord; onOpen: () => void }) {
  return (
    <IonItem button detail onClick={onOpen}>
      <IonLabel>
        <h2>{recordName(record)}</h2>
        {record.finishedAt === null ? (
          <p>
            {COMMON_COPY.activeWorkout}
            {LIST_SEPARATOR}
            <ElapsedClock startedAt={record.startedAt} className="daily-record-clock" />
          </p>
        ) : (
          <p>{[formatTime(record.startedAt), FORMAT_COPY.minutes(summarize(record).minutes)].join(LIST_SEPARATOR)}</p>
        )}
      </IonLabel>
    </IonItem>
  )
}
