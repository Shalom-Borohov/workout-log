export type Span = { top: number; bottom: number }

const isLaidOut = ({ top, bottom }: Span) => bottom > top

function rawDelta(view: Span, box: Span): number {
  if (!isLaidOut(view) || !isLaidOut(box)) {
    return 0
  }

  if (box.top < view.top) {
    return box.top - view.top
  }

  if (box.bottom > view.bottom) {
    return Math.min(box.bottom - view.bottom, box.top - view.top)
  }

  return 0
}

export const revealDelta = (view: Span, box: Span) => Math.round(rawDelta(view, box)) || 0
