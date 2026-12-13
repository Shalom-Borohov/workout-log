export const CONTROL_NAME_PROPERTY = 'control'

export const CONTROL_NAME_ATTRIBUTE = `data-ph-capture-attribute-${CONTROL_NAME_PROPERTY}`

const UNREADABLE_CONTROLS = 'ion-button, ion-back-button, ion-item-option, ion-segment-button, ion-toggle'

const isUnreadableControl = (target: EventTarget): target is Element => target instanceof Element && target.matches(UNREADABLE_CONTROLS)

export function nameTappedControl(tap: Event) {
  const control = tap.composedPath().find(isUnreadableControl)

  if (!control) {
    return
  }

  const controlName = control.shadowRoot?.querySelector('[aria-label]')?.getAttribute('aria-label') || control.textContent?.trim()

  if (controlName && control.getAttribute(CONTROL_NAME_ATTRIBUTE) !== controlName) {
    control.setAttribute(CONTROL_NAME_ATTRIBUTE, controlName)
  }
}
