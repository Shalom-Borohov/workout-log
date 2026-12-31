import { useMemo, useRef, useState } from 'react'
import { useFinishedWorkouts } from '../../data/hooks'
import { saveWorkout } from '../../data/repo'
import { isSetHalfTicked, tickPairSet } from '../../domain/pairSet'
import { DEFAULT_DURATION_MINUTES, usualMinutes } from '../../domain/pastTime'
import { previousExerciseLookup } from '../../domain/progress'
import { MINUTE_MS } from '../../domain/time'
import type { SetLog, Workout, WorkoutItem } from '../../domain/types'
import {
  currentIndex,
  editSet,
  firstUnfinished,
  isDone,
  isSkipped,
  itemAt,
  itemRefs,
  nextUnfinished,
  tickAll,
  toggleSkip,
  untickAll,
} from '../../domain/workoutEdits'
import { followIndex } from '../../domain/workoutStructure'
import { useSave } from '../../hooks/useSave'
import { recordLastError } from '../../data/lastError'
import { DOUBLE_TAP_IGNORED_MS, ignoreTapsFor } from '../../navigation/tapGuard'
import { returnToRest, stopSetClock } from '../../rest/setClock'
import { useRestTimer } from './useRestTimer'

export type Travel = 'next' | 'prev' | null

type Position = { index: number; travel: Travel }

export function useLiveWorkout(initial: Workout) {
  const [workout, setWorkout] = useState(initial)
  const latest = useRef(initial)
  const stored = useRef(initial)
  const { saveFailed } = useSave()
  const [{ index, travel }, setPosition] = useState<Position>(() => ({ index: firstUnfinished(initial), travel: null }))
  const refs = itemRefs(workout)
  const total = refs.length
  const ref = refs[index]
  const item = itemAt(workout, ref)
  const active = workout.finishedAt === null
  const history = useFinishedWorkouts()
  const restTimer = useRestTimer(initial.id)
  const tickAllMemory = useRef(new Map<string, { before: WorkoutItem; after: WorkoutItem }>())

  const completedHalfSets = useRef(new Map<string, { set: number; before: WorkoutItem; after: WorkoutItem }>())

  const previous = useMemo(
    () => history && previousExerciseLookup(history, workout.startedAt),
    [history, workout.startedAt],
  )

  const lastLength = useMemo(
    () => (history ? usualMinutes(history, initial.routineId, initial.startedAt) : DEFAULT_DURATION_MINUTES),
    [history, initial.routineId, initial.startedAt],
  )

  async function saveOrTakeBack(before: Workout, next: Workout) {
    try {
      await saveWorkout(next)
      stored.current = next
    } catch (error) {
      recordLastError(error)

      if (latest.current !== next) {
        return
      }

      latest.current = stored.current
      setWorkout(stored.current)
      setPosition({ index: followIndex(before, stored.current, index), travel: null })
      saveFailed()
    }
  }

  function apply(edit: (current: Workout) => Workout) {
    const before = latest.current
    const next = edit(before)

    latest.current = next
    setWorkout(next)
    setPosition((position) => {
      const kept = followIndex(before, next, position.index)

      return kept === position.index ? position : { index: kept, travel: null }
    })
    void saveOrTakeBack(before, next)
  }

  function move(next: number) {
    setPosition((position) =>
      next === position.index ? position : { index: next, travel: next > position.index ? 'next' : 'prev' },
    )
  }

  function step(delta: 1 | -1) {
    const next = index + delta

    if (next >= 0 && next < total) {
      move(next)
    }
  }

  function guardFinishPill() {
    if (active && currentIndex(latest.current) === null) {
      ignoreTapsFor(DOUBLE_TAP_IGNORED_MS)
    }
  }

  function afterTick() {
    if (active) {
      stopSetClock()
    }
    guardFinishPill()

    if (!active || currentIndex(latest.current) === null) {
      return
    }
    restTimer.start()

    if (isDone(itemAt(latest.current, ref))) {
      moveOn()
    }
  }

  function changeSet(exercise: number, set: number, patch: Partial<SetLog>) {
    apply((current) => editSet(current, ref, exercise, set, patch))

    if (patch.done === true) {
      afterTick()
    }
  }

  function changePairSet(set: number, done: boolean) {
    const shown = itemAt(latest.current, ref)

    ignoreTapsFor(DOUBLE_TAP_IGNORED_MS)

    if (!done) {
      const completed = completedHalfSets.current.get(shown.id)
      const unchangedSinceCompleted = completed?.set === set && completed.after === shown

      apply((current) =>
        unchangedSinceCompleted ? untickAll(current, ref, completed.before) : tickPairSet(current, ref, set, false),
      )

      return
    }
    apply((current) => tickPairSet(current, ref, set, true))

    if (isSetHalfTicked(shown, set)) {
      completedHalfSets.current.set(shown.id, { set, before: shown, after: itemAt(latest.current, ref) })
    }
    afterTick()
  }

  function toggleItemDone() {
    const shown = itemAt(latest.current, ref)

    ignoreTapsFor(DOUBLE_TAP_IGNORED_MS)

    if (isDone(shown)) {
      const remembered = tickAllMemory.current.get(shown.id)
      const unchangedSinceTickAll = remembered?.after === shown

      apply((current) => untickAll(current, ref, unchangedSinceTickAll ? remembered.before : null))

      return
    }
    apply((current) => tickAll(current, ref))
    tickAllMemory.current.set(shown.id, { before: shown, after: itemAt(latest.current, ref) })
    afterTick()
  }

  function toggleItemSkip() {
    if (active && !isSkipped(itemAt(latest.current, ref))) {
      returnToRest()
    }
    apply((current) => toggleSkip(current, ref))
    guardFinishPill()

    if (active && isSkipped(itemAt(latest.current, ref))) {
      moveOn()
    }
  }

  function moveOn() {
    const next = nextUnfinished(latest.current, index)

    if (next !== null) {
      ignoreTapsFor(DOUBLE_TAP_IGNORED_MS)
      move(next)
    }
  }

  function finish(summary: string, minutes: number | null): Promise<void> {
    const finishedAt = minutes === null ? Date.now() : latest.current.startedAt + minutes * MINUTE_MS

    return saveWorkout({ ...latest.current, summary, finishedAt })
  }

  return {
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
  }
}
