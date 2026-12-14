import { type RefObject, useEffect, useRef } from 'react'
import { DOUBLE_TAP_IGNORED_MS, ignoreTapsFor } from '../../navigation/tapGuard'
import { revealDelta, type Span } from './revealDelta'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const GLIDE_MS = DOUBLE_TAP_IGNORED_MS

const BREATHING_ROOM_PX = 12

type Scroll = { duration: number; ignoreTaps: boolean }

const QUIET_JUMP: Scroll = { duration: 0, ignoreTaps: false }

const afterSetChange = (): Scroll => ({
  duration: window.matchMedia(REDUCED_MOTION_QUERY).matches ? 0 : GLIDE_MS,
  ignoreTaps: true,
})

interface IonicElement extends HTMLElement {
  componentOnReady(): Promise<unknown>
}

const isIonicElement = (element: Element | null): element is IonicElement => element !== null && 'componentOnReady' in element

const PARTS_DRAWN_LATER = 'ion-list, ion-item, ion-input'

async function drawn(target: HTMLElement) {
  const parts = [target.closest('ion-list'), ...target.querySelectorAll(PARTS_DRAWN_LATER)]

  await Promise.all(parts.filter(isIonicElement).map((part) => part.componentOnReady()))
}

interface Page {
  content: RefObject<HTMLIonContentElement | null>
  currentSet: RefObject<HTMLElement | null>
  pill: RefObject<HTMLDivElement | null>
}

function visibleSpan(content: HTMLElement, pill: HTMLElement | null): Span {
  const { top, bottom } = content.getBoundingClientRect()
  const end = pill === null ? bottom : Math.min(bottom, pill.getBoundingClientRect().top)

  return { top: top + BREATHING_ROOM_PX, bottom: end - BREATHING_ROOM_PX }
}

async function reveal({ content, currentSet, pill }: Page, { duration, ignoreTaps }: Scroll) {
  const target = currentSet.current

  if (target === null) {
    return
  }

  await drawn(target)

  const page = content.current

  if (page === null || !target.isConnected || currentSet.current !== target) {
    return
  }

  const delta = revealDelta(visibleSpan(page, pill.current), target.getBoundingClientRect())

  if (delta === 0) {
    return
  }

  if (ignoreTaps) {
    ignoreTapsFor(DOUBLE_TAP_IGNORED_MS)
  }
  await page.scrollByPoint(0, delta, duration)
}

async function uncoverBehindPill({ content, pill }: Page) {
  const page = content.current
  const shown = pill.current

  if (page === null || shown === null) {
    return
  }

  const covered = page.getBoundingClientRect().bottom - shown.getBoundingClientRect().top

  if (covered > 0) {
    await page.scrollByPoint(0, covered, afterSetChange().duration)
  }
}

async function openAtTop(page: Page) {
  await page.content.current?.scrollToTop(0)
  await reveal(page, QUIET_JUMP)
}

interface SetPosition {
  itemId: string
  exercise: number | undefined
  set: number | undefined
  setTotal: number
}

export function useCurrentSetInView(page: Page, { itemId, exercise, set, setTotal }: SetPosition, finishPillShown: boolean) {
  const shownItem = useRef<string | null>(null)
  const lastScroll = useRef<Promise<void>>(Promise.resolve())
  const finishPillWasShown = useRef(finishPillShown)
  const { content, currentSet, pill } = page

  useEffect(() => {
    const appeared = finishPillShown && !finishPillWasShown.current

    finishPillWasShown.current = finishPillShown

    if (appeared) {
      const scroll = () => uncoverBehindPill({ content, currentSet, pill })

      lastScroll.current = lastScroll.current.then(scroll, scroll)
    }
  }, [content, currentSet, pill, finishPillShown])

  useEffect(() => {
    const isNewItem = shownItem.current !== itemId
    const scroll = () => (isNewItem ? openAtTop({ content, currentSet, pill }) : reveal({ content, currentSet, pill }, afterSetChange()))

    shownItem.current = itemId
    lastScroll.current = lastScroll.current.then(scroll, scroll)
  }, [content, currentSet, pill, itemId, exercise, set, setTotal])

  useEffect(() => {
    const element = content.current

    if (element === null) {
      return
    }

    let height = element.getBoundingClientRect().height
    const jump = () => reveal({ content, currentSet, pill }, QUIET_JUMP)

    const observer = new ResizeObserver(() => {
      const shrunk = element.getBoundingClientRect().height < height

      height = element.getBoundingClientRect().height

      if (shrunk) {
        lastScroll.current = lastScroll.current.then(jump, jump)
      }
    })

    observer.observe(element)

    return () => observer.disconnect()
  }, [content, currentSet, pill])
}
