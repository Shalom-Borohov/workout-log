import type { RefObject } from 'react'
import './controls.css'

interface LivePillProps {
  pill: RefObject<HTMLDivElement | null>
  label: string
  onTap: () => void
}

export function LivePill({ pill, label, onTap }: LivePillProps) {
  return (
    <>
      <div className="back-to-current-space" />
      <div ref={pill} slot="fixed" className="back-to-current">
        <button type="button" className="plain-button back-to-current-pill" onClick={onTap}>
          {label}
        </button>
      </div>
    </>
  )
}
