import { IonIcon, IonItem, IonItemOption, IonItemOptions, IonItemSliding } from '@ionic/react'
import { checkmarkCircle } from 'ionicons/icons'
import { useRef } from 'react'
import { COMMON_COPY } from '../../copy/common'
import { LIVE_COPY } from './copy'
import { formatSet } from '../../domain/format'
import type { SetSpot } from '../../data/runningSetClock'
import type { SetLog, Target } from '../../domain/types'
import { CurrentSet } from './CurrentSet'
import { SetCheck } from '../../components/SetCheck'
import { useTickPop } from './useTickPop'

export type RowCheck = 'button' | 'mark' | 'none'

interface SetRowProps {
  title: string
  label: string
  target: Target
  set: SetLog
  check: RowCheck
  current: boolean
  clockSpot?: SetSpot
  tileRef?: (element: HTMLElement | null) => void
  canRemove: boolean
  onSelect: () => void
  onChange: (patch: Partial<SetLog>) => void
  onDuplicate: () => void
  onRemove: () => void
}

export function SetRow({ title, label, target, set, check, current, clockSpot, tileRef, canRemove, onSelect, onChange, onDuplicate, onRemove }: SetRowProps) {
  const sliding = useRef<HTMLIonItemSlidingElement>(null)
  const pop = useTickPop(set.done)

  function act(action: () => void) {
    void sliding.current?.close()
    action()
  }

  function toggle() {
    pop.toggled()
    onChange({ done: !set.done })
  }

  function select() {
    pop.reset()
    onSelect()
  }

  const mark = check === 'mark' && (
    <IonIcon className="set-mark" color="success" icon={checkmarkCircle} aria-label={LIVE_COPY.ticked} />
  )

  const checkButton = (size: 'large' | 'small') =>
    check === 'button' && (
      <SetCheck
        label={label}
        done={set.done}
        size={size}
        onToggle={toggle}
        popping={pop.popping}
        onPopEnd={pop.reset}
      />
    )

  return (
    <IonItemSliding ref={sliding} className="set-sliding">
      {current ? (
        <IonItem className="set-row set-row-current">
          <CurrentSet
            tileRef={tileRef}
            title={title}
            mark={mark}
            label={label}
            target={target}
            set={set}
            clockSpot={clockSpot}
            check={checkButton('large')}
            onChange={onChange}
          />
        </IonItem>
      ) : (
        <IonItem className={set.done ? 'set-row set-done' : 'set-row'}>
          <button type="button" className="plain-button set-select" onClick={select}>
            <span className="set-title">{title}</span>
            {mark}
            <span className="set-value">{formatSet(set, target)}</span>
          </button>
          {checkButton('small')}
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
