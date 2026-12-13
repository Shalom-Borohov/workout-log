import { dailyLogId } from '../../src/domain/daily'
import type {
  Activity,
  DailyExercise,
  DailyLog,
  Routine,
  RoutineExercise,
  RoutineItem,
  SetLog,
  Target,
  Workout,
  WorkoutExercise,
} from '../../src/domain/types'

export const reps = (count: number): Target => ({ kind: 'reps', reps: count })

export const seconds = (duration: number): Target => ({ kind: 'duration', seconds: duration })

export const oct = (day: number, hour = 10, minute = 0) => new Date(2026, 9, day, hour, minute).getTime()

export const done = (weight: number | null, amount: number): SetLog => ({ weight, amount, done: true })

export const open = (weight: number | null, amount: number): SetLog => ({ weight, amount, done: false })

export function exercise(name: string, sets: SetLog[], target: Target = reps(10)): WorkoutExercise {
  return { name, target, sets, skipped: false, tip: '', note: '' }
}

interface WorkoutInput {
  id: string
  startedAt: number
  finishedAt?: number | null
  exercises: WorkoutExercise[]
}

export function workout({ id, startedAt, finishedAt = startedAt + 3600000, exercises }: WorkoutInput): Workout {
  return {
    kind: 'routine',
    id,
    routineId: 'r1',
    routineName: 'אימון גוף מלא',
    startedAt,
    finishedAt,
    summary: '',
    sections: [
      {
        name: 'עיקרי',
        items: exercises.map((workoutExercise, index) => ({ id: `i${index}`, exercises: [workoutExercise] })),
      },
    ],
  }
}

interface ActivityInput {
  id: string
  name?: string
  startedAt: number
  finishedAt?: number
  summary?: string
  location?: string
}

export function itemWorkout(exercises: WorkoutExercise[], finishedAt: number | null = null): Workout {
  const empty = workout({ id: 'w1', startedAt: oct(26), finishedAt, exercises: [] })

  return { ...empty, sections: [{ name: 'עיקרי', items: [{ id: 'i0', exercises }] }] }
}

export const retarget =
  (exerciseIndex: number, target: Target) =>
  (item: RoutineItem): RoutineItem => ({
    ...item,
    exercises: item.exercises.map((routineExercise, index) => (index === exerciseIndex ? { ...routineExercise, target } : routineExercise)),
  })

export function activity({
  id,
  name = 'אגרוף תאילנדי',
  startedAt,
  finishedAt = startedAt + 3600000,
  summary = '',
  location = '',
}: ActivityInput): Activity {
  return { kind: 'activity', id, name, startedAt, finishedAt, summary, location }
}

type ExerciseInput = Pick<RoutineExercise, 'name' | 'target'> & Partial<Pick<RoutineExercise, 'weight' | 'tip'>>

export const routineExercise = ({ name, target, weight = null, tip = '' }: ExerciseInput): RoutineExercise => ({
  name,
  target,
  weight,
  tip,
})

export function routine(id: string, name: string, exercises: ExerciseInput[][], sets = 3): Routine {
  return {
    id,
    name,
    daily: false,
    color: null,
    archived: false,
    createdAt: 0,
    updatedAt: 0,
    sections: [
      {
        id: `${id}-s1`,
        name: 'עיקרי',
        sets,
        items: exercises.map((item, index) => ({ id: `${id}-i${index}`, sets: null, exercises: item.map(routineExercise) })),
      },
    ],
  }
}

type DailyOptions = Partial<Pick<Routine, 'color' | 'archived'>>

export const dailyRoutine = (id: string, name: string, exercises: ExerciseInput[][] = [], { color = 'red', archived = false }: DailyOptions = {}): Routine => ({
  ...routine(id, name, exercises),
  daily: true,
  color,
  archived,
})

export const dailyLog = (routineId: string, date: string, exercises: DailyExercise[] = []): DailyLog => ({
  id: dailyLogId(routineId, date),
  routineId,
  date,
  exercises,
})
