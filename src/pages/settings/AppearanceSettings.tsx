import { IonItem, IonLabel, IonList, IonListHeader, IonSegment, IonSegmentButton } from '@ionic/react'
import { useId } from 'react'
import { applyAppearance } from '../../components/appearance'
import { saveAppearance, useAppearance } from '../../data/appearance'
import { APPEARANCES, isAppearance } from '../../domain/appearance'
import { SETTINGS_COPY } from './copy'

export function AppearanceSettings() {
  const headerId = useId()
  const appearance = useAppearance()

  function choose(chosen: unknown) {
    if (isAppearance(chosen)) {
      saveAppearance(chosen)
      applyAppearance(chosen)
    }
  }

  return (
    <>
      <IonListHeader id={headerId}>
        <IonLabel>{SETTINGS_COPY.appearance}</IonLabel>
      </IonListHeader>
      <IonList inset>
        <IonItem>
          <IonSegment
            aria-labelledby={headerId}
            value={appearance}
            onIonChange={(event) => choose(event.detail.value)}
          >
            {APPEARANCES.map((option) => (
              <IonSegmentButton key={option} value={option}>
                <IonLabel>{SETTINGS_COPY.appearanceNames[option]}</IonLabel>
              </IonSegmentButton>
            ))}
          </IonSegment>
        </IonItem>
      </IonList>
    </>
  )
}
