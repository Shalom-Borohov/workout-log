import {
  type ActionSheetButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonReorder,
  IonReorderGroup,
  IonTitle,
  IonToolbar,
  type ReorderEndCustomEvent,
  useIonActionSheet,
} from '@ionic/react'
import { addCircle } from 'ionicons/icons'
import { useState } from 'react'
import { ButtonRow } from '../../components/ButtonRow'
import { NamedModal } from '../../components/NamedModal'
import { FULL_SHEET } from '../../components/sheet'
import { COMMON_COPY } from '../../copy/common'
import { moveItem, newSection } from '../../domain/routineEdit'
import type { RoutineSection } from '../../domain/types'
import { ROUTINES_COPY } from './copy'

interface Props {
  isOpen: boolean
  sections: RoutineSection[]
  onDone: (arranged: RoutineSection[]) => void
  onClose: () => void
}

const isBlank = (section: RoutineSection) => section.name.trim() === ''

const sectionTitle = (section: RoutineSection) => (isBlank(section) ? ROUTINES_COPY.sectionName : section.name)

export function SectionOrderSheet({ isOpen, sections, onDone, onClose }: Props) {
  const [draft, setDraft] = useState<RoutineSection[] | null>(null)
  const [presentMenu] = useIonActionSheet()
  const arranged = draft ?? sections

  function move(from: number, to: number) {
    setDraft((current) => moveItem(current ?? sections, from, to))
  }

  function addFirst() {
    const section = newSection(crypto.randomUUID(), ROUTINES_COPY.newSection)

    setDraft((current) => [section, ...(current ?? sections)])
  }

  function reorder(event: ReorderEndCustomEvent) {
    const { from, to } = event.detail

    event.detail.complete()
    move(from, to)
  }

  function openMoveMenu(index: number) {
    const up: ActionSheetButton[] = index > 0 ? [{ text: ROUTINES_COPY.moveSectionUp, handler: () => move(index, index - 1) }] : []

    const down: ActionSheetButton[] =
      index < arranged.length - 1 ? [{ text: ROUTINES_COPY.moveSectionDown, handler: () => move(index, index + 1) }] : []

    void presentMenu({
      header: sectionTitle(arranged[index]),
      buttons: [...up, ...down, { text: COMMON_COPY.cancel, role: 'cancel' }],
    })
  }

  function dismissed() {
    setDraft(null)
    onClose()
  }

  return (
    <NamedModal label={ROUTINES_COPY.arrangeSections} isOpen={isOpen} onDidDismiss={dismissed} {...FULL_SHEET}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onClose}>{COMMON_COPY.cancel}</IonButton>
          </IonButtons>
          <IonTitle>{ROUTINES_COPY.arrangeSections}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong onClick={() => onDone(arranged)}>
              {COMMON_COPY.done}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList inset>
          <IonItem button detail={false} onClick={addFirst}>
            <IonIcon slot="start" color="primary" icon={addCircle} aria-hidden="true" />
            <IonLabel color="primary">{ROUTINES_COPY.addSectionFirst}</IonLabel>
          </IonItem>
        </IonList>
        <IonList inset>
          <IonReorderGroup disabled={false} onIonReorderEnd={reorder}>
            {arranged.map((section, index) => (
              <ButtonRow
                key={section.id}
                label={sectionTitle(section)}
                onClick={() => openMoveMenu(index)}
                controls={<IonReorder slot="end" onClick={(event) => event.stopPropagation()} />}
              >
                <IonLabel color={isBlank(section) ? 'medium' : undefined}>{sectionTitle(section)}</IonLabel>
              </ButtonRow>
            ))}
          </IonReorderGroup>
        </IonList>
      </IonContent>
    </NamedModal>
  )
}
