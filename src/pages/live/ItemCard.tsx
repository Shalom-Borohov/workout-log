import { IonNote, IonText } from '@ionic/react'
import type { ReactNode } from 'react'
import { LIVE_COPY } from './copy'
import type { WorkoutItem } from '../../domain/types'
import { hasTickedSet, isSkipped, itemTitle } from '../../domain/workoutEdits'
import { ExerciseNotes, Tips } from './ItemNotes'
import { ItemSets } from './ItemSets'
import type { Travel } from './useLiveWorkout'
import type { SetSelection } from './useSetSelection'
import './motion.css'

interface ItemCardProps {
  travel: Travel
  item: WorkoutItem
  sectionName: string
  position: number
  total: number
  selection: SetSelection
  liveWorkoutId: string | null
  onNote: () => void
  headingAction: ReactNode
  children: ReactNode
}

export function ItemCard({
  travel,
  item,
  sectionName,
  position,
  total,
  selection,
  liveWorkoutId,
  onNote,
  headingAction,
  children,
}: ItemCardProps) {
  return (
    <div className={travel ? `item-card item-enter-${travel}` : 'item-card'}>
      <div className="item-heading">
        <div className="item-section-row">
          <IonNote className="item-section">
            {[sectionName, LIVE_COPY.positionOf(position, total)].filter((part) => part !== '').join(' · ')}
          </IonNote>
          {headingAction}
        </div>
        <IonText>
          <h1>{itemTitle(item)}</h1>
        </IonText>
        <Tips item={item} />
        {isSkipped(item) && (
          <IonNote className="item-skipped">{hasTickedSet(item) ? LIVE_COPY.skippedRest : LIVE_COPY.skippedExercise}</IonNote>
        )}
      </div>
      <ItemSets item={item} selection={selection} liveWorkoutId={liveWorkoutId} />
      <ExerciseNotes item={item} onNote={onNote} />
      {children}
    </div>
  )
}
