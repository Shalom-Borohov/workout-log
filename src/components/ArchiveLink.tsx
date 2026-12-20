import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react'
import { COMMON_COPY } from '../copy/common'

export function ArchiveLink({ path, count }: { path: string; count: number }) {
  if (count === 0) {
    return null
  }

  return (
    <IonList inset>
      <IonItem button detail routerLink={path}>
        <IonLabel>{COMMON_COPY.archived}</IonLabel>
        <IonNote slot="end">{count}</IonNote>
      </IonItem>
    </IonList>
  )
}
