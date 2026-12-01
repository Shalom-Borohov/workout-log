import { IonItem, IonItemOption, IonItemOptions, IonItemSliding, IonLabel, IonNote } from '@ionic/react'
import { useRef } from 'react'
import { hideFlat } from '../../data/hiddenFlat'
import type { FlatExercise } from '../../domain/flatExercises'
import { useSave } from '../../hooks/useSave'
import { exerciseHistoryPath } from '../../navigation/paths'
import { EXERCISES_COPY } from './copy'

export function FlatRow({ flat }: { flat: FlatExercise }) {
  const { save } = useSave()
  const sliding = useRef<HTMLIonItemSlidingElement>(null)

  async function hide() {
    if (!(await save(() => hideFlat(flat.name, flat.bestWorkoutId)))) {
      void sliding.current?.close()
    }
  }

  return (
    <IonItemSliding ref={sliding}>
      <IonItem button detail routerLink={exerciseHistoryPath(flat.name)}>
        <IonLabel className="ion-text-wrap">
          <h2 className="flat-name">{flat.name}</h2>
        </IonLabel>
        <IonNote slot="end">{EXERCISES_COPY.flatFor(flat.weeks)}</IonNote>
      </IonItem>
      <IonItemOptions side="end">
        <IonItemOption color="medium" onClick={() => void hide()}>
          {EXERCISES_COPY.hide}
        </IonItemOption>
      </IonItemOptions>
    </IonItemSliding>
  )
}
