import { IonModal } from '@ionic/react'
import { type ComponentPropsWithRef, useMemo } from 'react'
import { COMMON_COPY } from '../copy/common'
import { FULL_HEIGHT } from './sheet'

type NamedModalProps = Omit<
  ComponentPropsWithRef<typeof IonModal>,
  'aria-label' | 'htmlAttributes' | 'onWillPresent' | 'onIonBreakpointDidChange'
> & { label: string }

const GRABBER = '[part="handle"]'

const grabberOf = (modal: HTMLIonModalElement) => modal.shadowRoot?.querySelector(GRABBER)

function showExpanded(modal: HTMLIonModalElement, breakpoint: number | undefined) {
  grabberOf(modal)?.setAttribute('aria-expanded', String(breakpoint === FULL_HEIGHT))
}

function nameGrabber(modal: HTMLIonModalElement) {
  grabberOf(modal)?.setAttribute('aria-label', COMMON_COPY.resizeSheet)
  showExpanded(modal, modal.initialBreakpoint)
}

export function NamedModal({ label, ...modalProps }: NamedModalProps) {
  const dialogAttributes = useMemo(() => ({ 'aria-label': label }), [label])

  return (
    <IonModal
      key={label}
      htmlAttributes={dialogAttributes}
      onWillPresent={(event) => nameGrabber(event.target)}
      onIonBreakpointDidChange={(event) => showExpanded(event.target, event.detail.breakpoint)}
      {...modalProps}
    />
  )
}
