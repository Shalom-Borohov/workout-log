import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, vi } from 'vitest'
import { actionSheetPresented, buttonByLabel, ionElement } from './ionic'
import { renderAt } from './renderAt'

type User = ReturnType<typeof userEvent.setup>

export const heading = (name: string) => screen.findByText(name, { selector: 'h1' })

export const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

export const cardButton = (text: string) => screen.findByText(text, { selector: '.item-actions ion-button' })

export const headingButton = (text: string) => screen.findByText(text, { selector: '.item-section-row ion-button' })

export async function enabledPreviousButton() {
  const button = screen.getByText('הקודם', { selector: 'ion-button' })

  await waitFor(() => expect(button).not.toHaveClass('button-disabled'))

  return button
}

export const restButton = () => document.querySelector('ion-button.rest-button')

export const openRest = async (user: User) => user.click(await ionElement('ion-button.rest-button'))

export async function openMenu() {
  const presented = actionSheetPresented()

  fireEvent.click(await buttonByLabel('פעולות לתרגיל'))
  await presented

  return Array.from(document.querySelectorAll('.action-sheet-button'), (button) => button.textContent)
}

export async function openOverviewEditing() {
  const user = userEvent.setup()

  renderAt('/tabs/timeline/workout/w1')
  await user.click(await buttonByLabel('כל התרגילים'))
  await user.click(await screen.findByText('עריכה', { selector: 'ion-modal ion-button' }))

  return user
}

export async function chooseFromMenu(text: string) {
  await openMenu()
  fireEvent.click(screen.getByText(text, { selector: '.action-sheet-button-label' }))
}

export async function tickSquat(user: User, set: number) {
  await user.click(await screen.findByRole('button', { name: `סקוואט סט ${set}`, pressed: false }))
}

export function spyPlayed() {
  const played: boolean[] = []

  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    played.push(this.muted)

    return Promise.resolve()
  })

  return played
}

export async function passTime(milliseconds: number) {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds)
  })
}

export const press = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }))

export const tickSet = async (name: string) =>
  fireEvent.click(await screen.findByRole('button', { name, pressed: false }))

export async function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}
