import {
  IonButton,
  IonIcon,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  useIonRouter,
} from '@ionic/react'
import { play } from 'ionicons/icons'
import type { MouseEvent } from 'react'
import { useRef } from 'react'
import { ButtonRow } from '../../components/ButtonRow'
import { COMMON_COPY } from '../../copy/common'
import { ROUTINES_COPY } from './copy'
import { deleteRoutine } from '../../data/repo'
import { countLabel, LIST_SEPARATOR } from '../../domain/format'
import { lastDoneText } from '../../domain/lastDone'
import { exercisesOf, hasExercises } from '../../domain/progress'
import type { Routine } from '../../domain/types'
import { useConfirmDelete } from '../../hooks/useConfirmDelete'
import { useSave } from '../../hooks/useSave'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import { ROUTINES_PATH, routinePath } from '../../navigation/paths'
import { useDuplicateRoutine } from './useDuplicateRoutine'

function rowLine(routine: Routine, lastDoneAt: number | undefined, now: number): string {
  const exercises = countLabel(exercisesOf(routine).length, ROUTINES_COPY.oneExercise, COMMON_COPY.exercises)

  return lastDoneAt === undefined ? exercises : `${lastDoneText(lastDoneAt, now)}${LIST_SEPARATOR}${exercises}`
}

interface RoutineRowProps {
  routine: Routine
  lastDoneAt: number | undefined
  now: number
}

export function RoutineRow({ routine, lastDoneAt, now }: RoutineRowProps) {
  const router = useIonRouter()
  const confirmDelete = useConfirmDelete()
  const startWorkout = useStartWorkout(ROUTINES_PATH)
  const duplicateRoutine = useDuplicateRoutine(ROUTINES_PATH)
  const sliding = useRef<HTMLIonItemSlidingElement>(null)
  const { save } = useSave()

  function start(event: MouseEvent) {
    event.stopPropagation()
    void startWorkout(routine)
  }

  function remove() {
    confirmDelete({
      header: COMMON_COPY.deleteWorkoutQuestion,
      message: routine.name,
      onConfirm: () => void save(() => deleteRoutine(routine.id)),
      onCancel: () => void sliding.current?.close(),
    })
  }

  function duplicate() {
    void sliding.current?.close()
    void duplicateRoutine(routine)
  }

  return (
    <IonItemSliding ref={sliding}>
      <ButtonRow
        label={routine.name}
        detail
        onClick={() => router.push(routinePath(ROUTINES_PATH, routine.id))}
        controls={
          <IonButton
            slot="end"
            size="small"
            shape="round"
            className="start-button"
            aria-label={ROUTINES_COPY.startRoutine(routine.name)}
            disabled={!hasExercises(routine)}
            onClick={start}
          >
            <IonIcon slot="start" icon={play} aria-hidden="true" />
            {ROUTINES_COPY.start}
          </IonButton>
        }
      >
        <IonLabel>
          <h2>{routine.name}</h2>
          <p>{rowLine(routine, lastDoneAt, now)}</p>
        </IonLabel>
      </ButtonRow>
      <IonItemOptions side="end">
        <IonItemOption color="medium" onClick={duplicate}>
          {ROUTINES_COPY.duplicate}
        </IonItemOption>
        <IonItemOption color="danger" expandable onClick={remove}>
          {COMMON_COPY.delete}
        </IonItemOption>
      </IonItemOptions>
    </IonItemSliding>
  )
}
