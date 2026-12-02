import type { RefObject } from 'react'
import { LIVE_COPY } from './copy'
import './controls.css'

interface BackToCurrentProps {
  pill: RefObject<HTMLDivElement | null>
  onBack: () => void
}

export function BackToCurrent({ pill, onBack }: BackToCurrentProps) {
  return (
    <>
      <div className="back-to-current-space" />
      <div ref={pill} slot="fixed" className="back-to-current">
        <button type="button" className="plain-button back-to-current-pill" onClick={onBack}>
          {LIVE_COPY.backToCurrent}
        </button>
      </div>
    </>
  )
}
