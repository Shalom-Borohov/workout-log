export const APPEARANCES = ['system', 'light', 'dark'] as const

export type Appearance = (typeof APPEARANCES)[number]

export const DEFAULT_APPEARANCE: Appearance = 'system'

export const isAppearance = (value: unknown): value is Appearance =>
  APPEARANCES.some((appearance) => appearance === value)
