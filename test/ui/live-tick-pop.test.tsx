import { fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { saveWorkout } from '../../src/data/repo'
import { resetDb } from '../helpers/db'
import { LOST_CONNECTION, saveFailureShown } from '../helpers/saveFailure'
import { headingButton } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, workout } from '../helpers/workouts'

const POP_CLASS = 'set-check-pop'

const squat = (sets: ReturnType<typeof open>[]) =>
  saveWorkout(workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', sets)] }))

const check = (set: number) => screen.findByRole('button', { name: `סקוואט סט ${set}` })

async function openWorkout() {
  const user = userEvent.setup()

  renderAt('/tabs/timeline/workout/w1')
  await check(1)

  return user
}

const endPop = (button: HTMLElement) => fireEvent(button, new Event('webkitAnimationEnd', { bubbles: true }))

beforeEach(async () => {
  await resetDb()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the ✓ pop', () => {
  it('pops the ✓ that was just ticked, until its animation ends', async () => {
    await squat([open(60, 10), open(60, 10), open(60, 10)])
    const user = await openWorkout()

    await user.click(await check(1))

    const ticked = await check(1)

    await waitFor(() => expect(ticked).toHaveAttribute('aria-pressed', 'true'))
    expect(ticked).toHaveClass(POP_CLASS)

    endPop(ticked)

    await waitFor(() => expect(ticked).not.toHaveClass(POP_CLASS))
  })

  it('does not pop on an untick, or on sets that were ticked before the page opened', async () => {
    await squat([done(60, 10), open(60, 10)])
    const user = await openWorkout()

    expect(await check(1)).not.toHaveClass(POP_CLASS)

    await user.click(await check(1))

    await waitFor(async () => expect(await check(1)).toHaveAttribute('aria-pressed', 'false'))
    expect(await check(1)).not.toHaveClass(POP_CLASS)
  })

  it('does not pop on סמן הכל', async () => {
    await squat([open(60, 10), open(60, 10)])
    const user = await openWorkout()

    await user.click(await headingButton('סמן הכל'))

    await waitFor(async () => expect(await check(2)).toHaveAttribute('aria-pressed', 'true'))
    expect(document.querySelector(`.${POP_CLASS}`)).toBeNull()
  })

  it('does not pop on סמן הכל after a tick that failed to save', async () => {
    await squat([open(60, 10), open(60, 10), open(60, 10)])
    const user = await openWorkout()

    vi.spyOn(db.workouts, 'put').mockRejectedValueOnce(LOST_CONNECTION)
    await user.click(await check(1))
    await saveFailureShown()
    await waitFor(async () => expect(await check(1)).toHaveAttribute('aria-pressed', 'false'))

    await user.click(await headingButton('סמן הכל'))

    await waitFor(async () => expect(await check(1)).toHaveAttribute('aria-pressed', 'true'))
    expect(document.querySelector(`.${POP_CLASS}`)).toBeNull()
  })
})
