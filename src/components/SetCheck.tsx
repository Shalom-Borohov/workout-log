import { IonIcon } from '@ionic/react'
import { checkmarkCircle, ellipseOutline } from 'ionicons/icons'
import type { MouseEvent } from 'react'
import './SetCheck.css'

interface SetCheckProps {
  label: string
  done: boolean
  size: 'large' | 'small'
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void
  popping?: boolean
  onPopEnd?: () => void
}

export function SetCheck({ label, done, size, onToggle, popping = false, onPopEnd }: SetCheckProps) {
  return (
    <button
      type="button"
      className={`set-check set-check-${size}${popping ? ' set-check-pop' : ''}`}
      aria-label={label}
      aria-pressed={done}
      onClick={onToggle}
      onAnimationEnd={onPopEnd}
    >
      <IonIcon icon={done ? checkmarkCircle : ellipseOutline} aria-hidden="true" />
    </button>
  )
}
