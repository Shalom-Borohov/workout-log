import { COMMON_COPY } from '../../copy/common'
import { countLabel, LIST_SEPARATOR } from '../../domain/format'
import { lastDoneText } from '../../domain/lastDone'
import { exercisesOf } from '../../domain/progress'
import type { Routine } from '../../domain/types'
import { ROUTINES_COPY } from './copy'

export function rowLine(routine: Routine, lastDoneAt: number | undefined, now: number): string {
  const exercises = countLabel(exercisesOf(routine).length, ROUTINES_COPY.oneExercise, COMMON_COPY.exercises)

  return lastDoneAt === undefined ? exercises : `${lastDoneText(lastDoneAt, now)}${LIST_SEPARATOR}${exercises}`
}
