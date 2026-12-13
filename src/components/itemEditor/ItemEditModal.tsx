import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/react'
import { addCircle } from 'ionicons/icons'
import { COMMON_COPY } from '../../copy/common'
import { ITEM_EDITOR_COPY } from './copy'
import type { RoutineExercise, RoutineItem } from '../../domain/types'
import { ExerciseFields } from './ExerciseFields'
import {
  type Change,
  type ItemInSection,
  itemSets,
  MAX_SETS,
  MIN_SETS,
  setPair,
  withSets,
} from '../../domain/routineEdit'
import { NamedModal } from '../NamedModal'
import { FULL_SHEET } from '../sheet'
import { Stepper } from '../Stepper'

interface Props {
  editing: ItemInSection | undefined
  showStartWeight?: boolean
  onChange: (id: string, change: Change<RoutineItem>) => void
  onDelete: (id: string) => void
  onAddBefore: (id: string) => void
  onAddAfter: (id: string) => void
  onReplace: (id: string, exerciseIndex: number) => void
  onClose: () => void
}

type FormProps = Omit<Props, 'editing' | 'onClose'> & ItemInSection & { showStartWeight: boolean }

function ItemForm({ item, sectionSets, showStartWeight, onChange, onDelete, onAddBefore, onAddAfter, onReplace }: FormProps) {
  function changeExercise(index: number, change: Change<RoutineExercise>) {
    onChange(item.id, (current) => ({
      ...current,
      exercises: current.exercises.map((exercise, exerciseIndex) =>
        exerciseIndex === index ? change(exercise) : exercise,
      ),
    }))
  }

  return (
    <>
      <IonList inset>
        <IonItem>
          <IonLabel>{COMMON_COPY.sets}</IonLabel>
          <Stepper
            value={itemSets(item, sectionSets)}
            min={MIN_SETS}
            max={MAX_SETS}
            decreaseLabel={COMMON_COPY.removeSet}
            increaseLabel={COMMON_COPY.addSet}
            onChange={(sets) => onChange(item.id, (current) => withSets(current, sets, sectionSets))}
          />
        </IonItem>
      </IonList>
      {item.exercises.map((exercise, index) => (
        <ExerciseFields
          key={`${item.exercises.length}-${index}`}
          exercise={exercise}
          showStartWeight={showStartWeight}
          onChange={(change) => changeExercise(index, change)}
          onReplace={() => onReplace(item.id, index)}
        />
      ))}
      <IonList inset>
        <IonItem>
          <IonToggle
            checked={item.exercises.length > 1}
            onIonChange={(event) => onChange(item.id, (current) => setPair(current, event.detail.checked))}
          >
            {ITEM_EDITOR_COPY.pair}
          </IonToggle>
        </IonItem>
      </IonList>
      <IonList inset>
        <IonItem button detail={false} onClick={() => onAddBefore(item.id)}>
          <IonIcon slot="start" color="primary" icon={addCircle} aria-hidden="true" />
          <IonLabel color="primary">{ITEM_EDITOR_COPY.addExerciseBefore}</IonLabel>
        </IonItem>
        <IonItem button detail={false} onClick={() => onAddAfter(item.id)}>
          <IonIcon slot="start" color="primary" icon={addCircle} aria-hidden="true" />
          <IonLabel color="primary">{ITEM_EDITOR_COPY.addExerciseAfter}</IonLabel>
        </IonItem>
      </IonList>
      <IonList inset>
        <IonItem button detail={false} onClick={() => onDelete(item.id)}>
          <IonLabel color="danger">{ITEM_EDITOR_COPY.deleteExercise}</IonLabel>
        </IonItem>
      </IonList>
    </>
  )
}

export function ItemEditModal({ editing, showStartWeight = true, onClose, ...handlers }: Props) {
  return (
    <NamedModal label={ITEM_EDITOR_COPY.editExercise} isOpen={editing !== undefined} onDidDismiss={onClose} {...FULL_SHEET}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{ITEM_EDITOR_COPY.editExercise}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong onClick={onClose}>
              {COMMON_COPY.close}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {editing && (
          <ItemForm {...editing} {...handlers} showStartWeight={showStartWeight} />
        )}
      </IonContent>
    </NamedModal>
  )
}
