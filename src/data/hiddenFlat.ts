import type { HiddenFlat } from '../domain/types'
import { db } from './db'

export const HIDDEN_FLAT_KEY = 'hiddenFlat'

export async function hiddenFlat(): Promise<HiddenFlat[]> {
  const setting = await db.settings.get(HIDDEN_FLAT_KEY)

  return setting?.key === HIDDEN_FLAT_KEY ? setting.exercises : []
}

function updateHidden(change: (hidden: HiddenFlat[]) => HiddenFlat[]) {
  return db.transaction('rw', db.settings, async () => {
    await db.settings.put({ key: HIDDEN_FLAT_KEY, exercises: change(await hiddenFlat()) })
  })
}

const without = (hidden: HiddenFlat[], name: string) => hidden.filter((entry) => entry.name !== name)

export function hideFlat(name: string, bestWorkoutId: string) {
  return updateHidden((hidden) => [...without(hidden, name), { name, bestWorkoutId }])
}

export function showFlat(name: string) {
  return updateHidden((hidden) => without(hidden, name))
}
