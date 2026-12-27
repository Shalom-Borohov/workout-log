import { IonApp } from '@ionic/react'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NamedModal } from '../../src/components/NamedModal'
import { OPEN_MODAL, openingModalsPresented } from '../helpers/ionic'

const sheet = (isOpen: boolean) => (
  <IonApp>
    <NamedModal label="גיליון" isOpen={isOpen}>
      <p>תוכן</p>
    </NamedModal>
  </IonApp>
)

function holdFramesFromMount() {
  const heldFrames: FrameRequestCallback[] = []

  document.addEventListener(
    'ionMount',
    () => {
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => heldFrames.push(callback))
    },
    { once: true },
  )

  return () => {
    vi.restoreAllMocks()
    heldFrames.forEach((callback) => callback(performance.now()))
  }
}

async function openSheet() {
  const { rerender } = render(<IonApp />)

  rerender(sheet(true))
  const modal = (await screen.findByText('תוכן')).closest('ion-modal')

  if (!modal) {
    throw new Error('the sheet has not rendered')
  }

  return { modal, rerender }
}

async function openSheetWithHeldFrames() {
  const releaseFrames = holdFramesFromMount()

  return { ...(await openSheet()), releaseFrames }
}

async function closeAndRemoveSheetWhileOpening() {
  const { modal, releaseFrames, rerender } = await openSheetWithHeldFrames()

  rerender(sheet(false))
  rerender(<IonApp />)
  expect(modal.isConnected).toBe(false)

  return { modal, releaseFrames }
}

async function expectWaitToEndAfterOpening(modal: Element, continueOpening: () => void) {
  const finished: string[] = []

  modal.addEventListener('ionModalDidPresent', () => finished.push('sheet'))
  continueOpening()
  await openingModalsPresented().then(() => finished.push('wait'))
  await waitFor(() => expect(finished).toHaveLength(2))

  expect(finished).toEqual(['sheet', 'wait'])
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('waiting for opening sheets', () => {
  it('waits for a removed sheet to finish opening', async () => {
    const { modal, releaseFrames } = await closeAndRemoveSheetWhileOpening()

    await expectWaitToEndAfterOpening(modal, releaseFrames)
  })

  it('waits for a sheet that the page closed and opened again', async () => {
    const { modal, rerender } = await openSheet()

    await waitFor(() => expect(modal.matches(OPEN_MODAL)).toBe(true))
    rerender(sheet(false))
    await waitFor(() => expect(modal.matches(OPEN_MODAL)).toBe(false))

    await expectWaitToEndAfterOpening(modal, () => rerender(sheet(true)))
  })

  it('does not wait for a closed sheet that Ionic put back', async () => {
    const { modal, releaseFrames } = await closeAndRemoveSheetWhileOpening()

    releaseFrames()
    await waitFor(() => expect(modal.isConnected).toBe(true))

    await openingModalsPresented()
  })

  it('does not wait for a sheet that Ionic closed and put back still set to open', async () => {
    const { modal, releaseFrames, rerender } = await openSheetWithHeldFrames()

    rerender(<IonApp />)
    const closed = modal.dismiss()

    releaseFrames()
    await closed
    expect(modal.isConnected).toBe(true)
    expect(modal.isOpen).toBe(true)

    await openingModalsPresented()
  })
})
