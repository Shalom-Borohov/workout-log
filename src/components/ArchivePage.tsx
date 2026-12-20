import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
} from '@ionic/react'
import type { ReactNode } from 'react'
import { COMMON_COPY } from '../copy/common'
import { setRoutineArchived } from '../data/repo'
import type { Routine } from '../domain/types'
import { useSave } from '../hooks/useSave'
import { type RoutineHostPath, routinePath } from '../navigation/paths'

interface ArchivePageProps {
  home: RoutineHostPath
  archived: Routine[] | undefined
  label: (routine: Routine) => ReactNode
}

export function ArchivePage({ home, archived, label }: ArchivePageProps) {
  const router = useIonRouter()
  const { save } = useSave()

  useIonViewWillEnter(() => {
    if (archived?.length === 0) {
      router.push(home, 'back', 'pop')
    }
  }, [archived?.length])

  async function restore(id: string, last: boolean) {
    const restored = await save(() => setRoutineArchived(id, false))

    if (restored && last) {
      router.push(home, 'back', 'pop')
    }
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={home} text={COMMON_COPY.back} />
          </IonButtons>
          <IonTitle>{COMMON_COPY.archived}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {archived && archived.length > 0 && (
          <IonList inset>
            {archived.map((routine) => {
              const onRestore = () => void restore(routine.id, archived.length === 1)

              return (
                <IonItemSliding key={routine.id}>
                  <IonItem button detail routerLink={routinePath(home, routine.id)}>
                    <IonLabel>{label(routine)}</IonLabel>
                  </IonItem>
                  <IonItemOptions side="end" onIonSwipe={onRestore}>
                    <IonItemOption color="medium" expandable onClick={onRestore}>
                      {COMMON_COPY.restore}
                    </IonItemOption>
                  </IonItemOptions>
                </IonItemSliding>
              )
            })}
          </IonList>
        )}
      </IonContent>
    </IonPage>
  )
}
