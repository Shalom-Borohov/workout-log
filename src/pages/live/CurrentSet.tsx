import { COMMON_COPY } from '../../copy/common'
import { LIVE_COPY } from './copy'
import { amountUnit, toDisplayAmount } from '../../domain/format'
import { MAX_WEIGHT, maxAmount, realWeight } from '../../domain/limits'
import { amountPatch, weightPatch, weightText } from '../../domain/numberInput'
import type { SetSpot } from '../../data/runningSetClock'
import type { SetLog, Target } from '../../domain/types'
import { WEIGHT_STEP, amountStep, stepValue } from '../../domain/workoutEdits'
import type { ReactNode } from 'react'
import { SetTimer } from './SetTimer'
import { Stepper } from './Stepper'

interface CurrentSetProps {
  tileRef?: (element: HTMLElement | null) => void
  title: string
  mark: ReactNode
  label: string
  target: Target
  set: SetLog
  clockSpot?: SetSpot
  check: ReactNode
  onChange: (patch: Partial<SetLog>) => void
}

export function CurrentSet({ tileRef, title, mark, label, target, set, clockSpot, check, onChange }: CurrentSetProps) {
  const unit = amountUnit(target)
  const max = maxAmount(target)

  return (
    <div ref={tileRef} className="current-set">
      <span className="current-title">
        {title}
        {mark}
      </span>
      <div className="current-steppers">
        {target.kind === 'reps' && (
          <Stepper
            field={LIVE_COPY.weight}
            label={`${label} ${LIVE_COPY.weight}`}
            value={weightText(set.weight)}
            unit={LIVE_COPY.kg}
            inputMode="decimal"
            canDecrease={set.weight !== null && set.weight > 0}
            canIncrease={set.weight === null || set.weight < MAX_WEIGHT}
            onStep={(direction) => onChange({ weight: realWeight(stepValue(set.weight, direction * WEIGHT_STEP, MAX_WEIGHT)) })}
            onType={(text) => onChange(weightPatch(text))}
          />
        )}
        <Stepper
          field={target.kind === 'reps' ? COMMON_COPY.reps : LIVE_COPY.time}
          label={`${label} ${unit}`}
          value={String(toDisplayAmount(set.amount, target))}
          unit={unit}
          inputMode="numeric"
          canDecrease={set.amount > 0}
          canIncrease={set.amount < max}
          onStep={(direction) => onChange({ amount: stepValue(set.amount, direction * amountStep(target), max) })}
          onType={(text) => onChange(amountPatch(text, target))}
        />
        {clockSpot && <SetTimer spot={clockSpot} />}
      </div>
      {check}
    </div>
  )
}
