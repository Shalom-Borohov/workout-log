import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import {
  applyAppearance,
  DARK_PALETTE_CLASS,
  DARK_SCHEME_QUERY,
  followPhoneAppearance,
} from '../../src/components/appearance'
import { APPEARANCE_KEY, readAppearance, saveAppearance } from '../../src/data/appearance'

const testMatchMedia = window.matchMedia

let phoneIsDark = false
let phoneSchemeChanged = () => {}

function stubPhoneScheme(dark: boolean) {
  phoneIsDark = dark
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      get matches() {
        return phoneIsDark
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => {
        phoneSchemeChanged = listener
      },
    }),
  })
}

const root = document.documentElement

const isDark = () => root.classList.contains('ion-palette-dark')

afterEach(() => {
  Object.defineProperty(window, 'matchMedia', { writable: true, value: testMatchMedia })
})

describe('applying the appearance', () => {
  it('turns the app dark when dark is chosen on a light phone', () => {
    stubPhoneScheme(false)

    applyAppearance('dark')

    expect(isDark()).toBe(true)
    expect(root.style.colorScheme).toBe('dark')
  })

  it('keeps the app light when light is chosen on a dark phone', () => {
    stubPhoneScheme(true)

    applyAppearance('light')

    expect(isDark()).toBe(false)
    expect(root.style.colorScheme).toBe('light')
  })

  it('follows the phone when automatic', () => {
    stubPhoneScheme(true)
    applyAppearance('system')

    expect(isDark()).toBe(true)

    stubPhoneScheme(false)
    applyAppearance('system')

    expect(isDark()).toBe(false)
  })
})

describe('the page before the app loads', () => {
  const pageHead = readFileSync('index.html', 'utf8').split('</head>')[0]

  it('applies the saved appearance in the head, with the same key, class and query', () => {
    expect(pageHead).toContain(APPEARANCE_KEY)
    expect(pageHead).toContain(DARK_PALETTE_CLASS)
    expect(pageHead).toContain(DARK_SCHEME_QUERY)
  })
})

describe('following the phone', () => {
  it('turns dark as the phone does when automatic', () => {
    stubPhoneScheme(false)
    followPhoneAppearance()

    phoneIsDark = true
    phoneSchemeChanged()

    expect(isDark()).toBe(true)
  })

  it('stays light when light is chosen', () => {
    stubPhoneScheme(false)
    saveAppearance('light')
    followPhoneAppearance()

    phoneIsDark = true
    phoneSchemeChanged()

    expect(isDark()).toBe(false)
  })
})

describe('appearance choice', () => {
  it('follows the phone until one is chosen', () => {
    expect(readAppearance()).toBe('system')
  })

  it('reads back the chosen appearance', () => {
    saveAppearance('dark')

    expect(readAppearance()).toBe('dark')
  })

  it('is kept under its own workout-log key', () => {
    saveAppearance('light')

    expect(localStorage.getItem('workout-log:appearance')).toBe('light')
  })

  it('follows the phone when the stored value is not one it offers', () => {
    localStorage.setItem('workout-log:appearance', 'sepia')

    expect(readAppearance()).toBe('system')
  })
})
