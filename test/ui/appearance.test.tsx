import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppearanceSettings } from '../../src/pages/settings/AppearanceSettings'
import { resetDb } from '../helpers/db'
import { expectInOrder, ionChange, ionElement } from '../helpers/ionic'
import { renderAt } from '../helpers/renderAt'

const choose = async (label: string, appearance: string) =>
  ionChange(await screen.findByText(label, { selector: 'ion-segment-button ion-label' }), appearance)

const chosenAppearances = () => Array.from(document.querySelectorAll('ion-segment'), (segment) => segment.value)

async function chosenAppearance() {
  await ionElement('ion-segment')

  return chosenAppearances()
}

const root = document.documentElement

describe('appearance in Settings', () => {
  beforeEach(resetDb)

  it('offers automatic, light and dark above the colour, with automatic chosen', async () => {
    renderAt('/tabs/routines/settings')

    const segment = await ionElement('ion-segment')
    const labels = Array.from(segment.querySelectorAll('ion-label'), (label) => label.textContent)

    expect(labels).toEqual(['אוטומטי', 'בהיר', 'כהה'])
    expect(await chosenAppearance()).toEqual(['system'])
    await expectInOrder(['מראה', 'צבע', 'רקע'])
  })

  it('turns the app dark at once and keeps it after the app reopens', async () => {
    const { unmount } = renderAt('/tabs/routines/settings')

    await choose('כהה', 'dark')

    expect(root.classList.contains('ion-palette-dark')).toBe(true)
    expect(root.style.colorScheme).toBe('dark')

    unmount()
    renderAt('/tabs/routines/settings')

    expect(await chosenAppearance()).toEqual(['dark'])
  })

  it('shows the same choice on the other tab’s Settings page', async () => {
    render(
      <>
        <AppearanceSettings />
        <AppearanceSettings />
      </>,
    )

    ionChange((await screen.findAllByText('בהיר', { selector: 'ion-segment-button ion-label' }))[0], 'light')

    expect(chosenAppearances()).toEqual(['light', 'light'])
  })
})
