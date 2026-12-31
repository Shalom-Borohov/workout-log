import { IonLabel, IonList, IonListHeader } from '@ionic/react'
import { SetCheck } from '../../components/SetCheck'
import { LIVE_COPY } from './copy'
import { exercisesInSet, isSetHalfTicked, isSetTicked } from '../../domain/pairSet'
import type { WorkoutItem } from '../../domain/types'
import { isClockable, itemTitle } from '../../domain/workoutEdits'
import { setCount } from '../../domain/workoutStructure'
import { type RowCheck, SetRow } from './SetRow'
import type { Cell, SetSelection } from './useSetSelection'
import { useTickPop } from './useTickPop'
import './pairSets.css'

interface SetRowsProps {
  item: WorkoutItem
  selection: SetSelection
  liveWorkoutId: string | null
}

interface ExerciseSetRowProps extends SetRowsProps, Cell {
  check: RowCheck
  tileRef?: (element: HTMLElement | null) => void
}

function ExerciseSetRow({ item, selection, liveWorkoutId, exercise, set, check, tileRef }: ExerciseSetRowProps) {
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
      check={check}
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
        <ExerciseSetRow key={set} {...props} exercise={0} set={set} check="button" tileRef={props.selection.attachCurrentSet} />
      ))}
    </IonList>
  )
}

function PairSet({ set, ...props }: SetRowsProps & { set: number }) {
  const { item, selection } = props
  const current = selection.current?.set === set
  const ticked = isSetTicked(item, set)
  const halfTicked = isSetHalfTicked(item, set)
  const pop = useTickPop(ticked)

  function toggle() {
    pop.toggled()
    selection.changePairSet(set, !ticked)
  }

  return (
    <div className="pair-set" ref={current ? selection.attachCurrentSet : undefined}>
      <IonListHeader>
        <IonLabel>{LIVE_COPY.setNumber(set + 1)}</IonLabel>
      </IonListHeader>
      <div className="pair-card">
        <IonList inset>
          {item.exercises.map(
            (workoutExercise, exercise) =>
              set < workoutExercise.sets.length && (
                <ExerciseSetRow
                  key={exercise}
                  {...props}
                  exercise={exercise}
                  set={set}
                  check={halfTicked && workoutExercise.sets[set].done ? 'mark' : 'none'}
                />
              ),
          )}
        </IonList>
        <SetCheck
          label={LIVE_COPY.setOf(itemTitle({ exercises: exercisesInSet(item, set) }), set + 1)}
          done={ticked}
          size={current ? 'large' : 'small'}
          onToggle={toggle}
          popping={pop.popping}
          onPopEnd={pop.reset}
        />
      </div>
    </div>
  )
}

function PairSets(props: SetRowsProps) {
  return Array.from({ length: setCount(props.item) }, (_, set) => <PairSet key={set} {...props} set={set} />)
}

export function ItemSets(props: SetRowsProps) {
  return props.item.exercises.length > 1 ? <PairSets {...props} /> : <SingleSets {...props} />
}
