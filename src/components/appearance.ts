import { readAppearance } from '../data/appearance'
import type { Appearance } from '../domain/appearance'

export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

export const DARK_PALETTE_CLASS = 'ion-palette-dark'

export function applyAppearance(appearance: Appearance) {
  const dark = appearance === 'dark' || (appearance === 'system' && window.matchMedia(DARK_SCHEME_QUERY).matches)
  const root = document.documentElement

  root.classList.toggle(DARK_PALETTE_CLASS, dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
}

export function followPhoneAppearance() {
  window.matchMedia(DARK_SCHEME_QUERY).addEventListener('change', () => applyAppearance(readAppearance()))
}
