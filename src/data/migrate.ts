import { plannedExercises } from '../domain/daily'
import { nextDrillColor } from '../domain/drillColors'
import type {
  Activity,
  DailyLog,
  RestoreCopySetting,
  Routine,
  RoutineExercise,
  RoutineHistory,
  RoutineItem,
  RoutineSection,
  RoutineVersion,
  Workout,
  WorkoutExercise,
  WorkoutItem,
  WorkoutRecord,
  WorkoutSection,
} from '../domain/types'

type Legacy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

export type LegacyRoutineExercise = Legacy<RoutineExercise, 'weight' | 'tip'>

export type LegacyRoutineItem = Omit<Legacy<RoutineItem, 'sets'>, 'exercises'> & { exercises: LegacyRoutineExercise[] }

export type LegacyRoutineSection = Omit<RoutineSection, 'items'> & { items: LegacyRoutineItem[] }

export type LegacyRoutineVersion = Omit<RoutineVersion, 'sections'> & { sections: LegacyRoutineSection[] }

export type LegacyRoutineHistory = Omit<RoutineHistory, 'others'> & { others: LegacyRoutineVersion[] }

export type LegacyRoutine = Omit<Legacy<Routine, 'createdAt' | 'daily' | 'color' | 'archived'>, 'sections' | 'history'> & {
  sections: LegacyRoutineSection[]
  history?: LegacyRoutineHistory
}

export type LegacyDailyLog = Legacy<DailyLog, 'exercises'>

export type LegacyWorkoutExercise = Legacy<WorkoutExercise, 'tip' | 'note'>

export type LegacyWorkoutItem = Omit<WorkoutItem, 'exercises'> & { exercises: LegacyWorkoutExercise[] }

export type LegacyWorkoutSection = Omit<WorkoutSection, 'items'> & { items: LegacyWorkoutItem[] }

export type LegacyWorkout = Omit<Legacy<Workout, 'kind'>, 'sections'> & { sections: LegacyWorkoutSection[] }

export type LegacyActivity = Legacy<Activity, 'location'>

export type LegacyRecord = LegacyWorkout | LegacyActivity

export type LegacyRestoreCopy = Legacy<RestoreCopySetting, 'activityDetails'>

function upgradeSections(sections: LegacyRoutineSection[]): RoutineSection[] {
  return sections.map((section) => ({
    ...section,
    items: section.items.map((item) => ({
      ...item,
      sets: item.sets ?? null,
      exercises: item.exercises.map((exercise) => ({ ...exercise, weight: exercise.weight ?? null, tip: exercise.tip ?? '' })),
    })),
  }))
}

function upgradeHistory(history: LegacyRoutineHistory): RoutineHistory {
  return {
    ...history,
    others: history.others.map((version) => ({ ...version, sections: upgradeSections(version.sections) })),
  }
}

export function upgradeRoutine({ history, ...routine }: LegacyRoutine): Routine {
  return {
    ...routine,
    ...(history && { history: upgradeHistory(history) }),
    daily: routine.daily ?? false,
    color: routine.color ?? null,
    archived: routine.archived ?? false,
    createdAt: routine.createdAt ?? routine.updatedAt,
    sections: upgradeSections(routine.sections),
  }
}

export function colorDailyRoutines(routines: Routine[]): Routine[] {
  const colored = new Map(routines.map((routine) => [routine.id, routine]))

  for (const routine of [...routines].sort((first, second) => first.createdAt - second.createdAt)) {
    if (routine.daily && routine.color === null) {
      colored.set(routine.id, { ...routine, color: nextDrillColor([...colored.values()]) })
    }
  }

  return [...colored.values()]
}

export function upgradeDailyLogs(logs: LegacyDailyLog[], routines: Routine[]): DailyLog[] {
  return logs.map((log) => {
    const routine = routines.find((candidate) => candidate.id === log.routineId)

    return { ...log, exercises: log.exercises ?? (routine ? plannedExercises(routine) : []) }
  })
}

export function upgradeWorkout(workout: LegacyWorkout): Workout {
  return {
    ...workout,
    kind: 'routine',
    sections: workout.sections.map((section) => ({
      ...section,
      items: section.items.map((item) => ({
        ...item,
        exercises: item.exercises.map((exercise) => ({ ...exercise, tip: exercise.tip ?? '', note: exercise.note ?? '' })),
      })),
    })),
  }
}

const upgradeActivity = (activity: LegacyActivity): Activity => ({ ...activity, location: activity.location ?? '' })

export function upgradeRecord(record: LegacyRecord): WorkoutRecord {
  return record.kind === 'activity' ? upgradeActivity(record) : upgradeWorkout(record)
}

export const upgradeRestoreCopy = (copy: LegacyRestoreCopy): RestoreCopySetting => ({
  ...copy,
  activityDetails: copy.activityDetails ?? [],
})

function carryInto(workout: Workout, latest: Map<string, string>): Workout {
  return {
    ...workout,
    sections: workout.sections.map((section) => ({
      ...section,
      items: section.items.map((item) => ({
        ...item,
        exercises: item.exercises.map((exercise) => {
          if (exercise.note !== '') {
            latest.set(exercise.name, exercise.note)

            return exercise
          }
          const carried = latest.get(exercise.name)

          return carried === undefined ? exercise : { ...exercise, note: carried }
        }),
      })),
    })),
  }
}

export function carryNotesForward(records: WorkoutRecord[]): WorkoutRecord[] {
  const latest = new Map<string, string>()
  const carried = [...records]

  const chronological = records
    .map((_, index) => index)
    .sort((first, second) => records[first].startedAt - records[second].startedAt)

  for (const index of chronological) {
    const record = records[index]

    if (record.kind !== 'activity') {
      carried[index] = carryInto(record, latest)
    }
  }

  return carried
}
