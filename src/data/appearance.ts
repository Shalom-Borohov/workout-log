import { useSyncExternalStore } from 'react'
import { type Appearance, DEFAULT_APPEARANCE, isAppearance } from '../domain/appearance'

export const APPEARANCE_KEY = 'workout-log:appearance'

const listeners = new Set<() => void>()

export function readAppearance(): Appearance {
  const saved = localStorage.getItem(APPEARANCE_KEY)

  return isAppearance(saved) ? saved : DEFAULT_APPEARANCE
}

export function saveAppearance(appearance: Appearance) {
  localStorage.setItem(APPEARANCE_KEY, appearance)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export const useAppearance = () => useSyncExternalStore(subscribe, readAppearance)
