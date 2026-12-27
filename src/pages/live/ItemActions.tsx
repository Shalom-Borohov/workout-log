import { IonButton, IonIcon } from '@ionic/react'
import { addOutline, arrowRedoOutline } from 'ionicons/icons'
import { COMMON_COPY } from '../../copy/common'
import { LIVE_COPY } from './copy'
import type { WorkoutItem } from '../../domain/types'
import { hasTickedSet, isDone, isSkipped } from '../../domain/workoutEdits'
import './controls.css'

interface ItemActionsProps {
  item: WorkoutItem
  onToggleSkip: () => void
  onAddSet: () => void
}

function skipLabel(item: WorkoutItem): string {
  if (isSkipped(item)) {
    return LIVE_COPY.unskip
  }

  return hasTickedSet(item) ? LIVE_COPY.skipRest : LIVE_COPY.skip
}

export function ItemActions({ item, onToggleSkip, onAddSet }: ItemActionsProps) {
  return (
    <div className="item-actions">
      <IonButton fill="clear" size="small" disabled={isDone(item)} onClick={onToggleSkip}>
        <IonIcon slot="start" icon={arrowRedoOutline} flipRtl aria-hidden="true" />
        {skipLabel(item)}
      </IonButton>
      <IonButton fill="clear" size="small" onClick={onAddSet}>
        <IonIcon slot="start" icon={addOutline} aria-hidden="true" />
        {COMMON_COPY.addSet}
      </IonButton>
    </div>
  )
}
