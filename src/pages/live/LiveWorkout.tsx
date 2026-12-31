import { IonContent, useIonRouter } from '@ionic/react'
import { useRef, useState } from 'react'
import { LIVE_COPY } from './copy'
import { useBackgroundUrl } from '../../data/hooks'
import { deleteWorkout } from '../../data/repo'
import type { Workout } from '../../domain/types'
import { addSet, currentIndex, duplicateSetAt, removeSetAt, setNotes, workoutProgress } from '../../domain/workoutEdits'
import { totalSets } from '../../domain/workoutStructure'
import { TIMELINE_PATH, type WorkoutHostPath, workoutDetailPath } from '../../navigation/paths'
import { FinishSheet, type SheetMode } from './FinishSheet'
import { ItemActions } from './ItemActions'
import { ItemCard } from './ItemCard'
import { ItemListModal, type ListMode } from './ItemListModal'
import { LiveFooter } from './LiveFooter'
import { LiveHeader } from './LiveHeader'
import { LivePill } from './LivePill'
import { NoteSheet } from './NoteSheet'
import { RoutineActions } from './RoutineActions'
import { TickAllButton } from './TickAllButton'
import { useItemMenu } from './useItemMenu'
import { useLiveSetClock } from './useLiveSetClock'
import { useLiveWorkout } from './useLiveWorkout'
import { useOverviewEditor } from './useOverviewEditor'
import { useCurrentSetInView } from './useCurrentSetInView'
import { useSetSelection } from './useSetSelection'
import { useItemSwipe } from './useSwipe'
import { ItemEditorSheets } from '../../components/itemEditor/ItemEditorSheets'
import { useSave } from '../../hooks/useSave'
import { useWakeLock } from '../../hooks/useWakeLock'
import './live.css'
import './photo.css'

export function LiveWorkout({ initial, tab }: { initial: Workout; tab: WorkoutHostPath }) {
  const router = useIonRouter()
  const { save } = useSave()

  const {
    workout,
    index,
    travel,
    total,
    ref,
    item,
    active,
    previous,
    lastLength,
    restTimer,
    apply,
    move,
    step,
    changeSet,
    changePairSet,
    toggleItemSkip,
    toggleItemDone,
    finish,
  } = useLiveWorkout(initial)

  const [sheet, setSheet] = useState<SheetMode | null>(null)
  const [listing, setListing] = useState<ListMode | null>(null)
  const [noting, setNoting] = useState(false)
  const content = useRef<HTMLIonContentElement>(null)
  const pill = useRef<HTMLDivElement>(null)
  const photo = useBackgroundUrl()
  const backTo = currentIndex(workout)
  const finishable = active && backTo === null
  const openNote = () => setNoting(true)

  useWakeLock(active)
  useItemSwipe(content, step)

  const setClock = useLiveSetClock(workout, active, item.id)

  const selection = useSetSelection(item, setClock.shownCell, {
    onChange: changeSet,
    onChangePairSet: changePairSet,
    onDuplicate: (exercise, set) => {
      setClock.stopShown()
      apply((current) => duplicateSetAt(current, ref, exercise, set))
    },
    onRemove: (exercise, set) => {
      setClock.stopShown()
      apply((current) => removeSetAt(current, ref, exercise, set))
    },
  })

  function showClock() {
    selection.clear()
    move(setClock.clockIndex)
    setClock.requestShow()
  }

  useCurrentSetInView(
    { content, currentSet: selection.currentSet, pill },
    {
      itemId: item.id,
      exercise: selection.current?.exercise,
      set: selection.current?.set,
      setTotal: totalSets(item),
      showRequest: setClock.showRequest,
    },
    finishable,
  )

  const editor = useOverviewEditor(workout, previous, apply)

  const openMenu = useItemMenu({
    item,
    selection,
    undoableExercise: editor.replacedExercise,
    onReplace: (exerciseIndex) => editor.flow.replace(item.id, exerciseIndex),
    onUndoReplace: editor.undoReplace,
    onAddAfter: () => editor.flow.addAfter(item.id),
    onSummary: () => setSheet('summary'),
    onEditWorkout: () => setListing('editing'),
  })

  async function saveSheet(summary: string, minutes: number | null) {
    if (sheet === 'summary') {
      setSheet(null)
      apply((current) => ({ ...current, summary }))

      return
    }

    if (await save(() => finish(summary, minutes))) {
      setSheet(null)
      router.push(workoutDetailPath(tab, workout.id), 'root', 'replace')
    }
  }

  async function remove() {
    if (await save(() => deleteWorkout(workout.id))) {
      setSheet(null)
      router.push(TIMELINE_PATH, 'root', 'replace')
    }
  }

  function leave() {
    if (active) {
      setSheet('finish')
    } else if (router.canGoBack()) {
      router.goBack()
    } else {
      router.push(workoutDetailPath(tab, workout.id), 'back', 'replace')
    }
  }

  return (
    <>
      <LiveHeader
        title={active ? workout.routineName : LIVE_COPY.editWorkout}
        startedAt={active ? workout.startedAt : null}
        progress={workoutProgress(workout)}
        restTimer={restTimer}
        clock={setClock.clock}
        onShowClock={showClock}
        onMenu={openMenu}
        onFinish={leave}
      />
      <IonContent
        ref={content}
        className={photo ? 'live-content live-photo' : 'live-content'}
        style={photo ? { backgroundImage: `url("${photo}")` } : undefined}
      >
        <ItemCard
          key={item.id}
          travel={travel}
          item={item}
          sectionName={workout.sections[ref.section].name}
          position={index + 1}
          total={total}
          selection={selection}
          liveWorkoutId={active ? workout.id : null}
          onNote={openNote}
          headingAction={
            <TickAllButton
              item={item}
              onToggle={() => {
                selection.clear()
                toggleItemDone()
              }}
            />
          }
        >
          <ItemActions
            item={item}
            onToggleSkip={toggleItemSkip}
            onAddSet={() => apply((current) => addSet(current, ref))}
          />
        </ItemCard>
        {active && backTo !== null && backTo !== index && (
          <LivePill pill={pill} label={LIVE_COPY.backToCurrent} onTap={() => move(backTo)} />
        )}
        {finishable && <LivePill pill={pill} label={LIVE_COPY.finishWorkout} onTap={() => setSheet('finish')} />}
      </IonContent>
      <LiveFooter index={index} total={total} onMove={move} onList={() => setListing('progress')} />
      <ItemListModal
        mode={listing}
        workout={workout}
        current={index}
        editor={editor}
        onEdit={apply}
        onSelect={(next) => {
          move(next)
          setListing(null)
        }}
        onModeChange={setListing}
      />
      <ItemEditorSheets
        flow={editor.flow}
        editing={editor.editing}
        showStartWeight={false}
        onChange={editor.change}
        onDelete={editor.remove}
      />
      <NoteSheet
        isOpen={noting}
        item={item}
        onCancel={() => setNoting(false)}
        onSave={(notes) => {
          apply((current) => setNotes(current, ref, notes))
          setNoting(false)
        }}
      />
      <FinishSheet
        mode={sheet}
        workout={workout}
        lastLength={lastLength}
        onCancel={() => setSheet(null)}
        onSave={saveSheet}
        onDelete={remove}
      >
        <RoutineActions workout={workout} onEdit={apply} unsavedOnly />
      </FinishSheet>
    </>
  )
}
