import { useRef, type FocusEvent, type MouseEvent, type PointerEvent } from 'react'

const selectWhole = (input: HTMLInputElement) => input.setSelectionRange(0, input.value.length)

export function useSelectAllOnTap() {
  const focusedBeforeTap = useRef(false)

  return {
    onFocus: (event: FocusEvent<HTMLIonInputElement>) => {
      if (event.target instanceof HTMLInputElement) {
        selectWhole(event.target)
      }
    },
    onPointerDown: (event: PointerEvent<HTMLIonInputElement>) => {
      focusedBeforeTap.current = event.currentTarget.contains(document.activeElement)
    },
    onClick: (event: MouseEvent<HTMLIonInputElement>) => {
      if (!focusedBeforeTap.current) {
        void event.currentTarget.getInputElement().then(selectWhole)
      }
    },
  }
}
