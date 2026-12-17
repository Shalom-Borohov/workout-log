import { IonItem, IonItemOption, IonItemOptions, IonItemSliding } from '@ionic/react'
import { useRef, useState } from 'react'
import { COMMON_COPY } from '../../copy/common'
import { LIVE_COPY } from './copy'
import { formatSet } from '../../domain/format'
import type { SetSpot } from '../../data/runningSetClock'
import type { SetLog, Target } from '../../domain/types'
import { CurrentSet } from './CurrentSet'
import { SetCheck } from '../../components/SetCheck'

interface SetRowProps {
  title: string
  label: string
  target: Target
  set: SetLog
  current: boolean
  clockSpot?: SetSpot
  tileRef?: (element: HTMLElement | null) => void
  canRemove: boolean
  onSelect: () => void
  onChange: (patch: Partial<SetLog>) => void
  onDuplicate: () => void
  onRemove: () => void
}

export function SetRow({ title, label, target, set, current, clockSpot, tileRef, canRemove, onSelect, onChange, onDuplicate, onRemove }: SetRowProps) {
  const sliding = useRef<HTMLIonItemSlidingElement>(null)
  const [justTicked, setJustTicked] = useState(false)

  if (justTicked && !set.done) {
    setJustTicked(false)
  }

  function act(action: () => void) {
    void sliding.current?.close()
    action()
  }

  function toggle() {
    setJustTicked(!set.done)
    onChange({ done: !set.done })
  }

  function select() {
    setJustTicked(false)
    onSelect()
  }

  const check = (size: 'large' | 'small') => (
    <SetCheck
      label={label}
      done={set.done}
      size={size}
      onToggle={toggle}
      popping={justTicked && set.done}
      onPopEnd={() => setJustTicked(false)}
    />
  )

  return (
    <IonItemSliding ref={sliding} className="set-sliding">
      {current ? (
        <IonItem className="set-row set-row-current">
          <CurrentSet
            tileRef={tileRef}
            title={title}
            label={label}
            target={target}
            set={set}
            clockSpot={clockSpot}
            check={check('large')}
            onChange={onChange}
          />
        </IonItem>
      ) : (
        <IonItem className={set.done ? 'set-row set-done' : 'set-row'}>
          <button type="button" className="plain-button set-select" onClick={select}>
            <span className="set-title">{title}</span>
            <span className="set-value">{formatSet(set, target)}</span>
          </button>
          {check('small')}
        </IonItem>
      )}
      <IonItemOptions side="end">
        <IonItemOption color="medium" onClick={() => act(onDuplicate)}>
          {LIVE_COPY.duplicateSet}
        </IonItemOption>
        {canRemove && (
          <IonItemOption color="danger" expandable onClick={() => act(onRemove)}>
            {COMMON_COPY.delete}
          </IonItemOption>
        )}
      </IonItemOptions>
    </IonItemSliding>
  )
}
