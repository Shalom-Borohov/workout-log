import { IonItem, IonLabel } from '@ionic/react'
import { WorkoutStats } from '../../components/WorkoutStats'
import { recordName } from '../../domain/activities'
import type { WorkoutWithChanges } from '../../domain/progress'
import { summaryLine } from '../../domain/timeline'
import { TIMELINE_PATH, workoutDetailPath } from '../../navigation/paths'
import { DateColumn } from './DateColumn'

export function WorkoutCard({ workout }: { workout: WorkoutWithChanges }) {
  return (
    <IonItem button detail routerLink={workoutDetailPath(TIMELINE_PATH, workout.id)}>
      <DateColumn record={workout} />
      <IonLabel className="workout-card">
        <h2 className="workout-card-title">{recordName(workout)}</h2>
        <p className="workout-card-meta">
          <WorkoutStats line={summaryLine(workout)} changes={workout.changes} />
        </p>
      </IonLabel>
    </IonItem>
  )
}
