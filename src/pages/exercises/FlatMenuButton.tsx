import { IonButton, IonIcon, useIonActionSheet } from '@ionic/react'
import { ellipsisHorizontal } from 'ionicons/icons'
import { COMMON_COPY } from '../../copy/common'
import { hideFlat, showFlat } from '../../data/hiddenFlat'
import { useSave } from '../../hooks/useSave'
import { EXERCISES_COPY } from './copy'
import type { FlatEntry } from './useFlatExercises'

export function FlatMenuButton({ flat }: { flat: FlatEntry }) {
  const [present] = useIonActionSheet()
  const { save } = useSave()
  const toggle = () => (flat.hidden ? showFlat(flat.name) : hideFlat(flat.name, flat.bestWorkoutId))

  function openMenu() {
    void present({
      header: flat.name,
      buttons: [
        { text: flat.hidden ? EXERCISES_COPY.showInFlat : EXERCISES_COPY.hideFromFlat, handler: () => void save(toggle) },
        { text: COMMON_COPY.cancel, role: 'cancel' },
      ],
    })
  }

  return (
    <IonButton aria-label={COMMON_COPY.exerciseActions} onClick={openMenu}>
      <IonIcon slot="icon-only" icon={ellipsisHorizontal} aria-hidden="true" />
    </IonButton>
  )
}
