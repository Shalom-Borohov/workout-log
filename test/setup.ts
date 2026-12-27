import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { setupIonicReact } from '@ionic/react'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { DARK_PALETTE_CLASS } from '../src/components/appearance'
import { saveSeenVersion } from '../src/data/seenVersion'
import { openingModalsPresented } from './helpers/ionic'

const SLOW_FIRST_RENDER_MS = 5_000

configure({ asyncUtilTimeout: SLOW_FIRST_RENDER_MS })

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

Object.defineProperty(window, 'IntersectionObserver', { writable: true, value: NoopIntersectionObserver })

class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(window, 'ResizeObserver', { configurable: true, writable: true, value: NoopResizeObserver })

Object.defineProperty(HTMLMediaElement.prototype, 'play', { writable: true, value: () => Promise.resolve() })
Object.defineProperty(HTMLMediaElement.prototype, 'pause', { writable: true, value: () => {} })
Object.defineProperty(Element.prototype, 'scrollTo', { writable: true, value: () => {} })

document.documentElement.dir = 'rtl'

setupIonicReact({ mode: 'ios' })

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('style')
  document.documentElement.classList.remove(DARK_PALETTE_CLASS)
  saveSeenVersion(__APP_VERSION__)
})

afterEach(async () => {
  try {
    await openingModalsPresented()
  } finally {
    cleanup()
  }
})
