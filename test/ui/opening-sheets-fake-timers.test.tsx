import { IonApp } from '@ionic/react'
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { NamedModal } from '../../src/components/NamedModal'
import { OPEN_MODAL } from '../helpers/ionic'

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
})

it('can end while a sheet is still opening under fake timers', async () => {
  const { rerender } = render(<IonApp />)

  rerender(
    <IonApp>
      <NamedModal label="גיליון" isOpen>
        <p>תוכן</p>
      </NamedModal>
    </IonApp>,
  )
  await screen.findByText('תוכן')

  expect(document.querySelector(OPEN_MODAL)).toBeNull()
})
