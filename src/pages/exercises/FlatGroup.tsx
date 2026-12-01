import { IonItem, IonItemSliding, IonLabel, IonList, IonListHeader } from '@ionic/react'
import { type FlatExercise, FLAT_VISIBLE_ROWS } from '../../domain/flatExercises'
import { EXERCISES_COPY } from './copy'
import { FlatRow } from './FlatRow'

interface Props {
  entries: FlatExercise[]
  expanded: boolean
  onExpand: () => void
}

export function FlatGroup({ entries, expanded, onExpand }: Props) {
  const shown = expanded ? entries : entries.slice(0, FLAT_VISIBLE_ROWS)
  const more = entries.length - shown.length

  return (
    <section>
      <IonListHeader>
        <IonLabel>{EXERCISES_COPY.flatTitle}</IonLabel>
      </IonListHeader>
      <IonList inset>
        {shown.map((flat) => (
          <FlatRow key={flat.name} flat={flat} />
        ))}
        {more > 0 && (
          <IonItemSliding disabled>
            <IonItem button detail={false} onClick={onExpand}>
              <IonLabel color="primary">{EXERCISES_COPY.moreFlat(more)}</IonLabel>
            </IonItem>
          </IonItemSliding>
        )}
      </IonList>
    </section>
  )
}
