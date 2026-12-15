import { type ActionSheetButton, type ReorderEndCustomEvent, useIonActionSheet } from '@ionic/react'
import { useRef } from 'react'
import { COMMON_COPY } from '../copy/common'

const CLICK_AFTER_GESTURE_MS = 500

export function useMoveMenu(titles: string[], move: (from: number, to: number) => void) {
  const [presentMenu] = useIonActionSheet()
  const gestureEndedAt = useRef(Number.NEGATIVE_INFINITY)

  function openMoveMenu(index: number) {
    if (titles.length < 2) {
      return
    }

    const up: ActionSheetButton[] = index > 0 ? [{ text: COMMON_COPY.moveUp, handler: () => move(index, index - 1) }] : []

    const down: ActionSheetButton[] =
      index < titles.length - 1 ? [{ text: COMMON_COPY.moveDown, handler: () => move(index, index + 1) }] : []

    void presentMenu({ header: titles[index], buttons: [...up, ...down, { text: COMMON_COPY.cancel, role: 'cancel' }] })
  }

  function endReorder(event: ReorderEndCustomEvent) {
    const { from, to, complete } = event.detail
    complete()
    gestureEndedAt.current = performance.now()

    if (from === to) {
      openMoveMenu(from)

      return
    }

    move(from, to)
  }

  function clickHandle(index: number) {
    if (performance.now() - gestureEndedAt.current < CLICK_AFTER_GESTURE_MS) {
      return
    }

    openMoveMenu(index)
  }

  return { openMoveMenu, endReorder, clickHandle }
}
