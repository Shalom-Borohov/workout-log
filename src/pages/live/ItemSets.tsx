import { IonLabel, IonList, IonListHeader } from '@ionic/react'
import { LIVE_COPY } from './copy'
import type { WorkoutItem } from '../../domain/types'
import { isClockable } from '../../domain/workoutEdits'
import { setCount } from '../../domain/workoutStructure'
import { SetRow } from './SetRow'
import type { Cell, SetSelection } from './useSetSelection'

interface SetRowsProps {
  item: WorkoutItem
  selection: SetSelection
  liveWorkoutId: string | null
}

interface ExerciseSetRowProps extends SetRowsProps, Cell {
  tileRef?: (element: HTMLElement | null) => void
}

function ExerciseSetRow({ item, selection, liveWorkoutId, exercise, set, tileRef }: ExerciseSetRowProps) {
  const workoutExercise = item.exercises[exercise]
  const setLog = workoutExercise.sets[set]
  const { current } = selection
  const timed = liveWorkoutId !== null && isClockable(workoutExercise, setLog)

  return (
    <SetRow
      title={item.exercises.length > 1 ? workoutExercise.name : LIVE_COPY.setNumber(set + 1)}
      label={LIVE_COPY.setOf(workoutExercise.name, set + 1)}
      target={workoutExercise.target}
      set={setLog}
      current={current !== undefined && current.exercise === exercise && current.set === set}
      clockSpot={
        timed
          ? { workoutId: liveWorkoutId, itemId: item.id, exerciseName: workoutExercise.name, exercise, set }
          : undefined
      }
      tileRef={tileRef}
      onSelect={() => selection.select({ exercise, set })}
      canRemove={workoutExercise.sets.length > 1}
      onChange={(patch) => selection.change(exercise, set, patch)}
      onDuplicate={() => selection.duplicate(exercise, set)}
      onRemove={() => selection.remove(exercise, set)}
    />
  )
}

function SingleSets(props: SetRowsProps) {
  return (
    <IonList inset>
      {props.item.exercises[0].sets.map((_, set) => (
        <ExerciseSetRow key={set} {...props} exercise={0} set={set} tileRef={props.selection.attachCurrentSet} />
      ))}
    </IonList>
  )
}

function PairSets(props: SetRowsProps) {
  const { current, attachCurrentSet } = props.selection

  return Array.from({ length: setCount(props.item) }, (_, set) => (
    <div key={set} className="pair-set" ref={current?.set === set ? attachCurrentSet : undefined}>
      <IonListHeader>
        <IonLabel>{LIVE_COPY.setNumber(set + 1)}</IonLabel>
      </IonListHeader>
      <IonList inset className="set-group">
        {props.item.exercises.map(
          (workoutExercise, exercise) =>
            set < workoutExercise.sets.length && (
              <ExerciseSetRow key={exercise} {...props} exercise={exercise} set={set} />
            ),
        )}
      </IonList>
    </div>
  ))
}

export function ItemSets(props: SetRowsProps) {
  return props.item.exercises.length > 1 ? <PairSets {...props} /> : <SingleSets {...props} />
}
