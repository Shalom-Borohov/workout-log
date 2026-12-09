import { IonItem, IonLabel, IonList, IonListHeader, IonNote, IonToggle } from '@ionic/react'
import { COMMON_COPY } from '../../copy/common'
import { saveRestOpen, useRestOpen } from '../../data/restSettings'
import { SETTINGS_COPY } from './copy'

export function RestSettings() {
  const restOpen = useRestOpen()

  return (
    <>
      <IonListHeader>
        <IonLabel>{COMMON_COPY.rest}</IonLabel>
      </IonListHeader>
      <IonList inset>
        <IonItem>
          <IonToggle checked={restOpen} onIonChange={(event) => saveRestOpen(event.detail.checked)}>
            {SETTINGS_COPY.restOpen}
          </IonToggle>
        </IonItem>
      </IonList>
      <IonNote className="list-footer">{SETTINGS_COPY.restOpenFooter}</IonNote>
    </>
  )
}
