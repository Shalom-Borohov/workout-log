import { IonButton, IonIcon } from '@ionic/react'
import { arrowUndoOutline, checkmarkDoneOutline } from 'ionicons/icons'
import { LIVE_COPY } from './copy'
import type { WorkoutItem } from '../../domain/types'
import { isDone } from '../../domain/workoutEdits'

interface TickAllButtonProps {
  item: WorkoutItem
  onToggle: () => void
}

export function TickAllButton({ item, onToggle }: TickAllButtonProps) {
  const ticked = isDone(item)

  return (
    <IonButton fill="clear" size="small" onClick={onToggle}>
      <IonIcon slot="start" icon={ticked ? arrowUndoOutline : checkmarkDoneOutline} flipRtl={ticked} aria-hidden="true" />
      {ticked ? LIVE_COPY.untickAll : LIVE_COPY.tickAll}
    </IonButton>
  )
}
