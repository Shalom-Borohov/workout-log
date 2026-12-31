import type { BodyArea } from './bodyAreas'
import type { DrillColor } from './drillColors'

export type { DrillColor }

export type Target = { kind: 'reps'; reps: number } | { kind: 'duration'; seconds: number }

export interface RoutineExercise {
  name: string
  target: Target
  weight: number | null
  tip: string
}

export interface ExerciseArea {
  name: string
  area: BodyArea
}

export interface ActivityDetails {
  name: string
  note: string
  location: string
}

export interface RoutineItem {
  id: string
  sets: number | null
  exercises: RoutineExercise[]
}

export interface RoutineSection {
  id: string
  name: string
  sets: number
  items: RoutineItem[]
}

export interface RoutineVersion {
  number: number
  changedAt: number
  sections: RoutineSection[]
}

export interface RoutineHistory {
  number: number
  changedAt: number
  open: boolean
  others: RoutineVersion[]
}

export interface Routine {
  id: string
  name: string
  daily: boolean
  color: DrillColor | null
  archived: boolean
  sections: RoutineSection[]
  createdAt: number
  updatedAt: number
  history?: RoutineHistory
}

export interface SetLog {
  weight: number | null
  amount: number
  done: boolean
}

export interface WorkoutExercise {
  name: string
  target: Target
  sets: SetLog[]
  skipped: boolean
  tip: string
  note: string
}

export interface ReplacedBy {
  id: string
  sets: number
}

export interface WorkoutItem {
  id: string
  exercises: WorkoutExercise[]
  replacedBy?: ReplacedBy
}

export interface WorkoutSection {
  name: string
  items: WorkoutItem[]
}

export interface Workout {
  kind: 'routine'
  id: string
  routineId: string
  routineName: string
  startedAt: number
  finishedAt: number | null
  summary: string
  sections: WorkoutSection[]
}

export interface Activity {
  kind: 'activity'
  id: string
  name: string
  startedAt: number
  finishedAt: number
  summary: string
  location: string
}

export type WorkoutRecord = Workout | Activity

export interface DailyExercise {
  name: string
  sets: number
  target: Target
}

export interface DailyLog {
  id: string
  routineId: string
  date: string
  exercises: DailyExercise[]
}

export interface BackgroundSetting {
  key: 'background'
  image: Blob
}

export interface BackupStatus {
  backedUpAt: number | null
  records: number
}

export interface BackupSetting extends BackupStatus {
  key: 'backup'
}

export interface DataSnapshot {
  routines: Routine[]
  workouts: WorkoutRecord[]
  dailyLogs: DailyLog[]
  exerciseAreas: ExerciseArea[]
  activityDetails: ActivityDetails[]
}

export interface RestoreUndoSetting {
  key: 'restoreUndo'
  until: number
  undone: boolean
}

export interface RestoreCopySetting extends DataSnapshot {
  key: 'restoreCopy'
  status: BackupStatus
}

export interface HiddenFlat {
  name: string
  bestWorkoutId: string
}

export interface HiddenFlatSetting {
  key: 'hiddenFlat'
  exercises: HiddenFlat[]
}

export type Setting = BackgroundSetting | BackupSetting | RestoreUndoSetting | RestoreCopySetting | HiddenFlatSetting
