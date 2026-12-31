import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react'
import { checkmark } from 'ionicons/icons'
import { useRef } from 'react'
import { NamedModal } from '../../components/NamedModal'
import { HALF_SHEET } from '../../components/sheet'
import { TOAST_OPTIONS } from '../../components/toast'
import { COMMON_COPY } from '../../copy/common'
import { switchRoutineVersion } from '../../data/repo'
import { countLabel, LIST_SEPARATOR, shortDate } from '../../domain/format'
import { exercisesOf } from '../../domain/progress'
import { currentVersion, FIRST_VERSION, routineVersions } from '../../domain/routineVersions'
import { HOUR_MS } from '../../domain/time'
import type { Routine, RoutineVersion } from '../../domain/types'
import { useNow } from '../../hooks/useNow'
import { useSave } from '../../hooks/useSave'
import { ROUTINES_COPY } from './copy'
import { differenceLines } from './differenceLines'

interface VersionRowProps {
  routine: Routine
  version: RoutineVersion
  now: number
  onChoose: () => void
}

function VersionRow({ routine, version, now, onChoose }: VersionRowProps) {
  const isCurrent = version.number === currentVersion(routine).number
  const dateLabel = version.number === FIRST_VERSION ? ROUTINES_COPY.versionCreated : ROUTINES_COPY.versionUpdated
  const exercises = countLabel(exercisesOf(version).length, ROUTINES_COPY.oneExercise, COMMON_COPY.exercises)

  return (
    <IonItem button detail={false} onClick={onChoose}>
      <IonLabel className="ion-text-wrap">
        <h2>{ROUTINES_COPY.version(version.number)}</h2>
        {isCurrent && <span className="visually-hidden">{ROUTINES_COPY.currentVersion}</span>}
        <p>{[dateLabel(shortDate(version.changedAt, now)), exercises].join(LIST_SEPARATOR)}</p>
        {!isCurrent && differenceLines(version.sections, routine.sections).map((line) => <p key={line}>{line}</p>)}
      </IonLabel>
      {isCurrent && <IonIcon slot="end" color="primary" icon={checkmark} aria-hidden="true" />}
    </IonItem>
  )
}

interface VersionsSheetProps {
  routine: Routine
  isOpen: boolean
  onClose: () => void
}

export function VersionsSheet({ routine, isOpen, onClose }: VersionsSheetProps) {
  const modal = useRef<HTMLIonModalElement>(null)
  const [presentToast, dismissToast] = useIonToast()
  const { save } = useSave()
  const now = useNow(HOUR_MS)

  const close = () => void modal.current?.dismiss()

  async function switchTo(number: number) {
    if (number === currentVersion(routine).number) {
      close()

      return
    }

    if (await save(() => switchRoutineVersion(routine.id, number))) {
      close()
      await dismissToast()
      void presentToast({ message: ROUTINES_COPY.movedToVersion(number), ...TOAST_OPTIONS })
    }
  }

  return (
    <NamedModal label={ROUTINES_COPY.versions} ref={modal} isOpen={isOpen} onDidDismiss={onClose} {...HALF_SHEET}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{ROUTINES_COPY.versions}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={close}>{COMMON_COPY.close}</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonListHeader>
          <IonLabel>{ROUTINES_COPY.differenceFromCurrent}</IonLabel>
        </IonListHeader>
        <IonList inset>
          {routineVersions(routine).map((version) => (
            <VersionRow
              key={version.number}
              routine={routine}
              version={version}
              now={now}
              onChoose={() => void switchTo(version.number)}
            />
          ))}
        </IonList>
        <IonNote className="list-footer">
          <span className="list-footer-line">{ROUTINES_COPY.versionsHint}</span>
          {!routine.daily && <span className="list-footer-line">{ROUTINES_COPY.versionsWeightsHint}</span>}
        </IonNote>
      </IonContent>
    </NamedModal>
  )
}
