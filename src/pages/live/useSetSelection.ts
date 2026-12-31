import { useRef, useState } from 'react'
import { useConfirmDelete } from '../../hooks/useConfirmDelete'
import { LIVE_COPY } from './copy'
import { isSetUntouched } from '../../domain/pairSet'
import type { SetLog, WorkoutItem } from '../../domain/types'
import { setCount } from '../../domain/workoutStructure'

export type Cell = { exercise: number; set: number }

export type NamedCell = { exerciseName: string; cell: Cell }

type Selected = NamedCell & { itemId: string }

interface SetHandlers {
  onChange: (exercise: number, set: number, patch: Partial<SetLog>) => void
  onChangePairSet: (set: number, done: boolean) => void
  onDuplicate: (exercise: number, set: number) => void
  onRemove: (exercise: number, set: number) => void
}

function cells(item: WorkoutItem): Cell[] {
  return Array.from({ length: setCount(item) }, (_, set) =>
    item.exercises.flatMap((workoutExercise, exercise) =>
      set < workoutExercise.sets.length ? [{ exercise, set }] : [],
    ),
  ).flat()
}

function firstUndone(item: WorkoutItem): Cell | undefined {
  const all = cells(item)

  return (
    all.find(({ set }) => isSetUntouched(item, set)) ??
    all.find(({ exercise, set }) => !item.exercises[exercise].sets[set].done)
  )
}

function stillThere(item: WorkoutItem, { exerciseName, cell: { exercise, set } }: NamedCell): boolean {
  const selectedExercise = item.exercises.at(exercise)

  return selectedExercise !== undefined && selectedExercise.name === exerciseName && set < selectedExercise.sets.length
}

export function useSetSelection(
  item: WorkoutItem,
  preferred: NamedCell | null,
  { onChange, onChangePairSet, onDuplicate, onRemove }: SetHandlers,
) {
  const [selected, setSelected] = useState<Selected | null>(null)
  const currentSet = useRef<HTMLElement | null>(null)
  const confirmDelete = useConfirmDelete()

  if (selected !== null && selected.itemId !== item.id) {
    setSelected(null)
  }

  if (selected === null && preferred !== null && stillThere(item, preferred)) {
    setSelected({ itemId: item.id, ...preferred })
  }

  function removeNow(exercise: number, set: number) {
    setSelected(null)
    onRemove(exercise, set)
  }

  return {
    current: selected !== null && stillThere(item, selected) ? selected.cell : firstUndone(item),
    currentSet,
    attachCurrentSet: (element: HTMLElement | null) => {
      currentSet.current = element
    },
    clear: () => setSelected(null),
    select: (cell: Cell) => setSelected({ itemId: item.id, exerciseName: item.exercises[cell.exercise].name, cell }),
    change: (exercise: number, set: number, patch: Partial<SetLog>) => {
      if (patch.done === true) {
        setSelected(null)
      }
      onChange(exercise, set, patch)
    },
    changePairSet: (set: number, done: boolean) => {
      if (done) {
        setSelected(null)
      }
      onChangePairSet(set, done)
    },
    duplicate: (exercise: number, set: number) => {
      setSelected(null)
      onDuplicate(exercise, set)
    },
    remove: (exercise: number, set: number) => {
      if (!item.exercises[exercise].sets[set].done) {
        removeNow(exercise, set)

        return
      }
      confirmDelete({
        header: LIVE_COPY.removeSetQuestion,
        message: LIVE_COPY.removeSetMessage,
        onConfirm: () => removeNow(exercise, set),
      })
    },
  }
}

export type SetSelection = ReturnType<typeof useSetSelection>
