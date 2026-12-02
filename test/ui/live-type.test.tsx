import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { resetDb, savedWorkout } from '../helpers/db'
import { pause } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, workout } from '../helpers/workouts'

const SELECTION_SETTLED_MS = 50

const firstSets = async () => (await savedWorkout('w1'))?.sections[0].items[0].exercises[0].sets

async function weightField() {
  const host = await screen.findByLabelText('סקוואט סט 1 משקל')
  const native = host.querySelector('input')

  if (!native) {
    throw new Error('the weight field has no native input')
  }

  return native
}

beforeEach(async () => {
  await resetDb()
  await saveWorkout(
    workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', [open(40, 10), open(40, 10)])] }),
  )
})

describe('typing a number in the live set', () => {
  it('tapping the weight selects all of it, so typing replaces it', async () => {
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await user.click(await weightField())
    await user.keyboard('42.5')
    await user.tab()

    await waitFor(async () => expect(await firstSets()).toEqual([open(42.5, 10), open(42.5, 10)]))
  })

  it('a weight typed right before ✓ is saved on the ticked set', async () => {
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await user.click(await weightField())
    await user.keyboard('42.5')
    await user.click(screen.getByRole('button', { name: 'סקוואט סט 1', pressed: false }))

    await waitFor(async () => expect((await firstSets())?.[0]).toEqual({ weight: 42.5, amount: 10, done: true }))
  })

  it('the tap that focuses the field selects all again after the tap moves the caret', async () => {
    renderAt('/tabs/timeline/workout/w1')
    const field = await weightField()

    fireEvent.pointerDown(field)
    act(() => field.focus())
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 2])
    field.setSelectionRange(1, 1)
    fireEvent.click(field)

    await waitFor(() => expect([field.selectionStart, field.selectionEnd]).toEqual([0, 2]))
  })

  it('a tap in a field that already has focus leaves the caret where it lands', async () => {
    renderAt('/tabs/timeline/workout/w1')
    const field = await weightField()

    act(() => field.focus())
    field.setSelectionRange(1, 1)
    fireEvent.pointerDown(field)
    fireEvent.click(field)

    expect([field.selectionStart, field.selectionEnd]).toEqual([1, 1])
  })

  it('a tap on the edge of a field that already has focus leaves the caret too', async () => {
    renderAt('/tabs/timeline/workout/w1')
    const field = await weightField()
    const edge = field.closest('ion-input')

    if (!edge) {
      throw new Error('the weight field is not inside ion-input')
    }

    act(() => field.focus())
    field.setSelectionRange(1, 1)
    fireEvent.pointerDown(edge)
    fireEvent.click(edge)
    await pause(SELECTION_SETTLED_MS)

    expect([field.selectionStart, field.selectionEnd]).toEqual([1, 1])
  })
})
