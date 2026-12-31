import { isRoutineWorkout } from '../domain/activities'
import { makeDaily } from '../domain/drillColors'
import { startWorkout } from '../domain/progress'
import type { WorkoutSummary } from '../domain/restorePreview'
import { closeVersion, type KeepOptions, keepVersion, switchVersion } from '../domain/routineVersions'
import type { DailyLog, Routine, Workout, WorkoutRecord } from '../domain/types'
import { BACKUP_KEY, db } from './db'

export async function saveRoutine(routine: Routine) {
  await db.routines.put(routine)
}

async function rewriteRoutine(id: string, rewrite: (routine: Routine, now: number) => Routine) {
  await db.transaction('rw', db.routines, async () => {
    const current = await db.routines.get(id)

    if (current) {
      const now = Date.now()

      await saveRoutine({ ...rewrite(current, now), updatedAt: now })
    }
  })
}

export const updateRoutine = (
  id: string,
  change: (routine: Routine) => Routine,
  options: KeepOptions = { startNew: false },
) => rewriteRoutine(id, (current, now) => keepVersion(current, change(current), now, options))

export const switchRoutineVersion = (id: string, number: number) =>
  rewriteRoutine(id, (current) => switchVersion(current, number))

export async function setRoutineDaily(id: string, daily: boolean) {
  await db.transaction('rw', db.routines, async () => {
    const routines = await db.routines.toArray()

    await updateRoutine(id, (current) => makeDaily(current, daily, routines))
  })
}

export const setRoutineArchived = (id: string, archived: boolean) =>
  updateRoutine(id, (current) => ({ ...current, archived }))

export async function addDailyRoutine(routine: Routine) {
  await db.transaction('rw', db.routines, async () => {
    await saveRoutine(makeDaily(routine, true, await db.routines.toArray()))
  })
}

export async function deleteRoutine(id: string) {
  await db.routines.delete(id)
}

export async function saveRecord(record: WorkoutRecord) {
  await db.workouts.put(record)
}

export async function saveWorkout(workout: Workout) {
  await saveRecord(workout)
}

export async function deleteWorkout(id: string) {
  await db.transaction('rw', db.workouts, db.settings, async () => {
    const record = await db.workouts.get(id)
    const setting = await db.settings.get(BACKUP_KEY)

    await db.workouts.delete(id)

    if (record && record.finishedAt !== null && setting?.key === BACKUP_KEY && setting.records > 0) {
      await db.settings.put({ ...setting, records: setting.records - 1 })
    }
  })
}

const finished = () => db.workouts.where('finishedAt').above(0)

export function finishedRecords(): Promise<WorkoutRecord[]> {
  return finished().reverse().sortBy('startedAt')
}

export const finishedCount = () => finished().count()

async function timedFinishedIdsNewestFirst() {
  const [idsNewestFirst, finishedIds] = await Promise.all([
    db.workouts.where('startedAt').below(Infinity).reverse().primaryKeys(),
    db.workouts.where('finishedAt').between(0, Infinity, false).primaryKeys(),
  ])

  const finishedSet = new Set(finishedIds)

  return idsNewestFirst.filter((id) => finishedSet.has(id))
}

export async function phoneWorkoutSummary(): Promise<WorkoutSummary> {
  const ids = await timedFinishedIdsNewestFirst()
  const newest = ids.length > 0 ? await db.workouts.get(ids[0]) : undefined

  return { count: ids.length, newestAt: newest ? newest.startedAt : null }
}

export async function finishedWorkouts(): Promise<Workout[]> {
  return (await finishedRecords()).filter(isRoutineWorkout)
}

export function activeWorkout(): Promise<Workout | undefined> {
  return db.workouts
    .orderBy('startedAt')
    .reverse()
    .filter((record): record is Workout => record.kind === 'routine' && record.finishedAt === null)
    .first()
}

async function freshWorkout(routine: Routine, startedAt: number): Promise<Workout> {
  return startWorkout(routine, await finishedWorkouts(), startedAt, () => crypto.randomUUID())
}

export function beginWorkout(routine: Routine): Promise<Workout> {
  return db.transaction('rw', db.workouts, db.routines, async () => {
    const active = await activeWorkout()
    if (active) {
      return active
    }
    const workout = await freshWorkout(routine, Date.now())
    await saveWorkout(workout)

    const stored = await db.routines.get(routine.id)

    if (stored) {
      await saveRoutine(closeVersion(stored))
    }

    return workout
  })
}

export async function addPastWorkout(routine: Routine, startedAt: number, durationMs: number): Promise<Workout> {
  const workout = { ...(await freshWorkout(routine, startedAt)), finishedAt: startedAt + durationMs }

  await saveWorkout(workout)

  return workout
}

export async function toggleDailyLog(log: DailyLog) {
  await db.transaction('rw', db.dailyLogs, async () => {
    if (await db.dailyLogs.get(log.id)) {
      await db.dailyLogs.delete(log.id)
    } else {
      await db.dailyLogs.put(log)
    }
  })
}

export async function removeDailyLog(id: string) {
  await db.dailyLogs.delete(id)
}

export async function logDailyDay(log: DailyLog) {
  await db.transaction('rw', db.dailyLogs, async () => {
    if (!(await db.dailyLogs.get(log.id))) {
      await db.dailyLogs.put(log)
    }
  })
}

export async function updateDailyLog(log: DailyLog) {
  await db.dailyLogs.update(log.id, { exercises: log.exercises })
}

export function dailyLogs(): Promise<DailyLog[]> {
  return db.dailyLogs.toArray()
}
