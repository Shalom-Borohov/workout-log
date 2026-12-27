import { IonIcon, IonItem, IonLabel, IonList, IonListHeader, IonNote, IonReorderGroup } from '@ionic/react'
import { addCircle, checkmarkCircle } from 'ionicons/icons'
import { COMMON_COPY } from '../../copy/common'
import { LIVE_COPY } from './copy'
import type { WorkoutItem, WorkoutSection } from '../../domain/types'
import { hasTickedSet, isDone, isSkipped, itemSetCounts, itemTitle } from '../../domain/workoutEdits'
import { canRemoveSection } from '../../domain/workoutStructure'
import { EditableItemRow } from '../../components/itemEditor/EditableItemRow'
import { useMoveMenu } from '../../hooks/useMoveMenu'

function DoneMark({ item }: { item: WorkoutItem }) {
  return isDone(item) && <IonIcon slot="end" color="success" icon={checkmarkCircle} aria-label={LIVE_COPY.completed} />
}

function SkippedSets({ item }: { item: WorkoutItem }) {
  const { done, total } = itemSetCounts(item)

  return isSkipped(item) && hasTickedSet(item) && <p>{LIVE_COPY.setsDone(done, total)}</p>
}

interface Props {
  section: WorkoutSection
  offset: number
  current: number
  editing: boolean
  canDelete: boolean
  onSelect: (index: number) => void
  onEditItem: (id: string) => void
  onDeleteItem: (id: string) => void
  onReorder: (from: number, to: number) => void
  onAdd: () => void
  onDeleteSection: () => void
}

function EditableItems({ section, canDelete, onEditItem, onDeleteItem, onReorder, onAdd, onDeleteSection }: Props) {
  const { endReorder, clickHandle } = useMoveMenu(section.items.map(itemTitle), onReorder)

  return (
    <>
      <IonReorderGroup disabled={false} onIonReorderEnd={endReorder}>
        {section.items.map((item, index) => {
          const title = itemTitle(item)

          return (
            <EditableItemRow
              key={item.id}
              title={title}
              canDelete={canDelete}
              onEdit={() => onEditItem(item.id)}
              onDelete={() => onDeleteItem(item.id)}
              onMoveMenu={() => clickHandle(index)}
            >
              <IonLabel>{title}</IonLabel>
              <DoneMark item={item} />
            </EditableItemRow>
          )
        })}
      </IonReorderGroup>
      <IonItem button detail={false} onClick={onAdd}>
        <IonIcon slot="start" color="primary" icon={addCircle} aria-hidden="true" />
        <IonLabel color="primary">{COMMON_COPY.addExercise}</IonLabel>
      </IonItem>
      {canRemoveSection(section) && (
        <IonItem
          button
          detail={false}
          onClick={onDeleteSection}
          aria-label={LIVE_COPY.deleteSectionLabel(section.name)}
        >
          <IonLabel color="danger">{COMMON_COPY.deleteSection}</IonLabel>
        </IonItem>
      )}
    </>
  )
}

function ProgressItems({ section, offset, current, onSelect }: Props) {
  return section.items.map((item, itemIndex) => {
    const index = offset + itemIndex

    return (
      <IonItem
        key={item.id}
        button
        detail={false}
        className={index === current ? 'list-current' : undefined}
        onClick={() => onSelect(index)}
      >
        <IonLabel>
          {itemTitle(item)}
          <SkippedSets item={item} />
        </IonLabel>
        <DoneMark item={item} />
        {isSkipped(item) && <IonNote slot="end">{COMMON_COPY.skipped}</IonNote>}
      </IonItem>
    )
  })
}

export function OverviewSection(props: Props) {
  return (
    <>
      <IonListHeader>
        <IonLabel>{props.section.name}</IonLabel>
      </IonListHeader>
      <IonList inset>{props.editing ? <EditableItems {...props} /> : <ProgressItems {...props} />}</IonList>
    </>
  )
}
