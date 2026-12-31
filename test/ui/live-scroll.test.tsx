import { IonContent } from '@ionic/core/components/ion-content.js'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import type { SetLog, WorkoutItem } from '../../src/domain/types'
import { guardTapsDuringTransitions } from '../../src/navigation/tapGuard'
import { resetDb } from '../helpers/db'
import { ionElement } from '../helpers/ionic'
import { cardButton, chooseFromMenu, heading, pause } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, seconds, workout } from '../helpers/workouts'

type Span = { top: number; bottom: number }

const SCREEN_WIDTH = 375

const FULL_CONTENT: Span = { top: 100, bottom: 597 }

const IN_VIEW: Span = { top: 200, bottom: 358 }

const BEHIND_FOOTER: Span = { top: 534, bottom: 692 }

const PILL_OFF_SCREEN: Span = { top: 1000, bottom: 1044 }

const PILL_ABOVE_FOOTER: Span = { top: 540, bottom: 584 }

const GLIDE_MS = 300

const IGNORED_MS = 300

const WELL_PAST_ANY_EARLIER_SCROLL_MS = 10_000

const WRITES_SETTLED_MS = 50

const SETTLE_MS = 50

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

let content: Span = FULL_CONTENT

let currentSet: Span = IN_VIEW

let pill: Span = PILL_OFF_SCREEN

let reduceMotion = false

const toRect = ({ top, bottom }: Span) => new DOMRect(0, top, SCREEN_WIDTH, bottom - top)

function spanOf(element: Element): Span {
  if (element.matches('ion-content.live-content')) {
    return content
  }

  if (element.matches('.back-to-current')) {
    return pill
  }

  const isPairTarget = element.matches('.pair-set') && element.querySelector('.set-row-current') !== null
  const isSingleTarget = element.matches('.set-row-current .current-set') && element.closest('.pair-set') === null

  return isPairTarget || isSingleTarget ? currentSet : { top: 0, bottom: 0 }
}

function pair(setsA: SetLog[], setsB: SetLog[]): WorkoutItem {
  return { id: 'p', exercises: [exercise('מתח', setsA), exercise('מקבילים', setsB)] }
}

async function savePairWorkout(item: WorkoutItem) {
  const base = workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [] })

  await saveWorkout({ ...base, sections: [{ name: 'סופר סט', items: [item] }] })
}

const threeSquatSets = (sets: SetLog[]) =>
  workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', sets)] })

const twoExercises = () =>
  workout({
    id: 'w1',
    startedAt: oct(26),
    finishedAt: null,
    exercises: [exercise('לחיצת חזה', [open(50, 10)]), exercise('חתירה', [open(40, 10), open(40, 10), open(40, 10)])],
  })

async function openWorkout() {
  renderAt('/tabs/timeline/workout/w1')
  await waitFor(() => expect(scrollToTop).toHaveBeenCalled())
  await pause(SETTLE_MS)
}

const tick = async (name: string) => fireEvent.click(await screen.findByRole('button', { name, pressed: false }))

function rowButton(title: Element) {
  const button = title.closest('button')

  if (!button) {
    throw new Error('the set title is not inside a row button')
  }

  return button
}

const mediaQuery = (query: string): MediaQueryList => ({
  matches: reduceMotion && query === REDUCED_MOTION_QUERY,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
})

function recordingResizeObserver(observers: ResizeObserverCallback[]) {
  return class {
    constructor(resized: ResizeObserverCallback) {
      observers.push(resized)
    }

    observe() {}

    unobserve() {}

    disconnect() {}
  }
}

let scrollByPoint = vi.spyOn(IonContent.prototype, 'scrollByPoint')

let scrollToTop = vi.spyOn(IonContent.prototype, 'scrollToTop')

beforeEach(async () => {
  await resetDb()
  content = FULL_CONTENT
  currentSet = IN_VIEW
  pill = PILL_OFF_SCREEN
  reduceMotion = false
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return toRect(spanOf(this))
  })
  scrollByPoint = vi.spyOn(IonContent.prototype, 'scrollByPoint').mockResolvedValue(undefined)
  scrollToTop = vi.spyOn(IonContent.prototype, 'scrollToTop').mockResolvedValue(undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the current set stays in view', () => {
  it('glides set 3 of a pair, both exercises, up from behind the footer', async () => {
    await savePairWorkout(pair([done(null, 8), open(null, 8), open(null, 8)], [done(null, 10), open(null, 10), open(null, 10)]))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    await tick('מתח + מקבילים סט 2')

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 107,GLIDE_MS))
  })

  it('reveals the set that takes the place of a deleted current set', async () => {
    await saveWorkout(threeSquatSets([open(40, 10), open(40, 10), open(40, 10)]))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    await chooseFromMenu('מחיקת סט 1')

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 107,GLIDE_MS))
  })

  it('jumps instead of gliding when Reduce Motion is on', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(mediaQuery)
    reduceMotion = true
    await savePairWorkout(pair([done(null, 8), open(null, 8), open(null, 8)], [done(null, 10), open(null, 10), open(null, 10)]))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    await tick('מתח + מקבילים סט 2')

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 107,0))
  })

  it('leaves the page alone when the next set is already in view', async () => {
    await savePairWorkout(pair([done(null, 8), open(null, 8), open(null, 8)], [done(null, 10), open(null, 10), open(null, 10)]))
    await openWorkout()

    await tick('מתח + מקבילים סט 2')
    await screen.findByRole('button', { name: 'מתח + מקבילים סט 2', pressed: true })

    expect(scrollByPoint).not.toHaveBeenCalled()
  })

  it('does not scroll when a weight is stepped', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', [open(40, 10)])] }))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    fireEvent.click(await screen.findByRole('button', { name: 'הגדלת משקל' }))
    expect(await screen.findByDisplayValue('41')).toBeInTheDocument()

    expect(scrollByPoint).not.toHaveBeenCalled()
  })

  it('reveals a set tapped below the footer', async () => {
    await saveWorkout(threeSquatSets([open(40, 10), open(40, 10), open(40, 10)]))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    fireEvent.click(rowButton(await screen.findByText('סט 3', { selector: '.set-title' })))

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 107,GLIDE_MS))
  })

  it('reveals a set added after every set was done', async () => {
    await saveWorkout(threeSquatSets([done(40, 10), done(40, 10), done(40, 10)]))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    fireEvent.click(await cardButton('הוספת סט'))

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 107,GLIDE_MS))
  })

  it('opens the next exercise at its top, then jumps to a hidden current set', async () => {
    await saveWorkout(twoExercises())
    await openWorkout()
    await heading('לחיצת חזה')
    await waitFor(() => expect(scrollToTop).toHaveBeenCalled())
    scrollToTop.mockClear()

    currentSet = BEHIND_FOOTER
    fireEvent.click(await screen.findByText('הבא', { selector: 'ion-footer ion-button' }))

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 107,0))
    expect(scrollToTop).toHaveBeenCalledWith(0)
    expect(scrollToTop.mock.invocationCallOrder[0]).toBeLessThan(scrollByPoint.mock.invocationCallOrder[0])
  })

  it('keeps the revealed set above the חזרה לתרגיל הנוכחי pill', async () => {
    await saveWorkout(twoExercises())
    await openWorkout()
    await heading('לחיצת חזה')

    currentSet = { top: 450, bottom: 570 }
    pill = PILL_ABOVE_FOOTER
    fireEvent.click(await screen.findByText('הבא', { selector: 'ion-footer ion-button' }))
    await screen.findByText('חזרה לתרגיל הנוכחי')

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 42, 0))
  })

  it('scrolls up what the סיום האימון pill covers when it appears', async () => {
    await saveWorkout(threeSquatSets([done(40, 10), done(40, 10), open(40, 10)]))
    await openWorkout()

    pill = PILL_ABOVE_FOOTER
    await tick('סקוואט סט 3')
    await screen.findByText('סיום האימון')

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 57, GLIDE_MS))
  })

  it('jumps the current set back into view when the page gets shorter', async () => {
    const observers: ResizeObserverCallback[] = []
    vi.stubGlobal('ResizeObserver', recordingResizeObserver(observers))
    await saveWorkout(threeSquatSets([open(40, 10), open(40, 10), open(40, 10)]))
    await openWorkout()
    await waitFor(() => expect(observers).toHaveLength(1))

    content = { top: 156, bottom: 597 }
    currentSet = { top: 480, bottom: 638 }
    observers.forEach((resized) => resized([], new ResizeObserver(() => {})))

    await waitFor(() => expect(scrollByPoint).toHaveBeenCalledWith(0, 53, 0))
  })

  it('does not jump again when the page gets shorter while it glides to the next set', async () => {
    const observers: ResizeObserverCallback[] = []
    vi.stubGlobal('ResizeObserver', recordingResizeObserver(observers))
    await saveWorkout(threeSquatSets([open(40, 10), open(40, 10), open(40, 10)]))
    await openWorkout()
    scrollByPoint.mockImplementation(async () => {
      await pause(GLIDE_MS)
      currentSet = IN_VIEW
    })

    currentSet = BEHIND_FOOTER
    await tick('סקוואט סט 1')
    await waitFor(() => expect(scrollByPoint).toHaveBeenCalled())
    content = { top: 156, bottom: 597 }
    observers.forEach((resized) => resized([], new ResizeObserver(() => {})))
    await pause(GLIDE_MS + SETTLE_MS)

    expect(scrollByPoint).toHaveBeenCalledTimes(1)
  })
})

describe('the stopwatch in the header', () => {
  const plankThenSquat = workout({
    id: 'w1',
    startedAt: oct(26),
    finishedAt: null,
    exercises: [exercise('פלאנק', [open(null, 90), open(null, 90)], seconds(90)), exercise('סקוואט', [open(40, 10)])],
  })

  const card = () => document.querySelector('.item-card')

  const stopButton = () => screen.getByRole('button', { name: 'עצירת שעון' })

  async function tapStopwatch() {
    fireEvent.click(await ionElement('ion-button.set-clock-button'))
    await pause(SETTLE_MS)
  }

  beforeEach(async () => {
    await saveWorkout(plankThenSquat)
    await openWorkout()
    fireEvent.click(await screen.findByRole('button', { name: 'הפעלת שעון' }))
    await pause(SETTLE_MS)
    scrollByPoint.mockClear()
  })

  afterEach(() => localStorage.clear())

  it('glides back to the clocked set after the page was scrolled away from it', async () => {
    const shownCard = card()
    currentSet = BEHIND_FOOTER

    await tapStopwatch()

    expect(scrollByPoint).toHaveBeenCalledExactlyOnceWith(0, 107, GLIDE_MS)
    expect(card()).toBe(shownCard)
    expect(card()).toHaveClass('item-card', { exact: true })
    expect(stopButton()).toHaveFocus()

    await tapStopwatch()

    expect(scrollByPoint).toHaveBeenCalledTimes(2)
  })

  it('glides back to the clocked set from another set of the exercise', async () => {
    fireEvent.click(rowButton(await screen.findByText('סט 2', { selector: '.set-title' })))
    await pause(SETTLE_MS)
    currentSet = BEHIND_FOOTER

    await tapStopwatch()

    expect(scrollByPoint).toHaveBeenCalledExactlyOnceWith(0, 107, GLIDE_MS)
    expect(stopButton()).toHaveFocus()
  })

  it('jumps to the clocked set from another exercise', async () => {
    fireEvent.click(await screen.findByText('הבא', { selector: 'ion-footer ion-button' }))
    await heading('סקוואט')
    await pause(SETTLE_MS)
    currentSet = BEHIND_FOOTER

    await tapStopwatch()

    expect(scrollByPoint).toHaveBeenCalledExactlyOnceWith(0, 107, 0)
    expect(stopButton()).toHaveFocus()
  })

  it('leaves the page alone when the clocked set is in view', async () => {
    await tapStopwatch()

    expect(scrollByPoint).not.toHaveBeenCalled()
    expect(stopButton()).toHaveFocus()
  })

  it('leaves focus alone when the exercise is opened without it', async () => {
    fireEvent.click(await screen.findByText('הבא', { selector: 'ion-footer ion-button' }))
    await heading('סקוואט')
    fireEvent.click(await screen.findByText('הקודם', { selector: 'ion-footer ion-button' }))
    await heading('פלאנק')
    await pause(SETTLE_MS)

    expect(stopButton()).not.toHaveFocus()
  })
})

describe('taps right after the page scrolls to the next set', () => {
  let release = () => {}
  let now = WELL_PAST_ANY_EARLIER_SCROLL_MS

  beforeEach(() => {
    now = Math.max(now, performance.now()) + WELL_PAST_ANY_EARLIER_SCROLL_MS
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    Object.defineProperty(document, 'getAnimations', { configurable: true, value: () => [] })
    release = guardTapsDuringTransitions(document)
  })

  afterEach(() => {
    release()
    Reflect.deleteProperty(document, 'getAnimations')
  })

  it('ignores a second tap that lands on the set that scrolled under the finger', async () => {
    await saveWorkout(threeSquatSets([open(40, 10), open(40, 10), open(40, 10)]))
    await openWorkout()

    currentSet = BEHIND_FOOTER
    await tick('סקוואט סט 1')
    await waitFor(() => expect(scrollByPoint).toHaveBeenCalled())
    await tick('סקוואט סט 2')
    await pause(WRITES_SETTLED_MS)

    expect(screen.getByRole('button', { name: 'סקוואט סט 2' })).toHaveAttribute('aria-pressed', 'false')

    now += IGNORED_MS + 1
    await tick('סקוואט סט 2')

    expect(await screen.findByRole('button', { name: 'סקוואט סט 2', pressed: true })).toBeInTheDocument()
  })

  it('counts the next tap at once when nothing scrolled', async () => {
    await saveWorkout(threeSquatSets([open(40, 10), open(40, 10), open(40, 10)]))
    await openWorkout()

    await tick('סקוואט סט 1')
    await tick('סקוואט סט 2')

    expect(await screen.findByRole('button', { name: 'סקוואט סט 2', pressed: true })).toBeInTheDocument()
  })
})
