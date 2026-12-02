import { describe, expect, it } from 'vitest'
import { revealDelta } from '../../src/pages/live/revealDelta'

const view = { top: 100, bottom: 597 }

describe('how far to scroll to show the current set', () => {
  it('stays put when the set is fully in view', () => {
    expect(revealDelta(view, { top: 300, bottom: 458 })).toBe(0)
  })

  it('scrolls down just enough to show a set behind the footer', () => {
    expect(revealDelta(view, { top: 534, bottom: 692 })).toBe(95)
  })

  it('scrolls up to a set above the view', () => {
    expect(revealDelta(view, { top: 40, bottom: 198 })).toBe(-60)
  })

  it('shows the top of a set taller than the view', () => {
    expect(revealDelta(view, { top: 300, bottom: 900 })).toBe(200)
  })

  it('stays put when the page or the set is not laid out', () => {
    expect(revealDelta({ top: 12, bottom: -12 }, { top: 0, bottom: 0 })).toBe(0)
    expect(revealDelta(view, { top: 0, bottom: 0 })).toBe(0)
  })

  it('ignores less than a pixel', () => {
    expect(revealDelta(view, { top: 300, bottom: 597.4 })).toBe(0)
  })

  it('rounds to whole pixels', () => {
    expect(revealDelta(view, { top: 534, bottom: 691.6 })).toBe(95)
  })
})
