import { fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { resetDb } from '../helpers/db'
import { cardButton, heading } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, workout } from '../helpers/workouts'

const FINISH_PILL = 'סיום האימון'

const finishPill = () => screen.queryByText(FINISH_PILL, { selector: '.back-to-current-pill' })

const running = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [done(60, 10)]), exercise('חתירה', [open(40, 10)])],
})

beforeEach(async () => {
  await resetDb()
})

describe('the סיום האימון pill', () => {
  it('appears once the last set is ticked, and opens the workout summary', async () => {
    const user = userEvent.setup()

    await saveWorkout(running)
    renderAt('/tabs/timeline/workout/w1')
    await heading('חתירה')

    expect(finishPill()).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'חתירה סט 1', pressed: false }))
    await user.click(await screen.findByText(FINISH_PILL, { selector: '.back-to-current-pill' }))

    expect(await screen.findByText('סיכום האימון', { selector: 'ion-title' })).toBeInTheDocument()
  })

  it('appears when the last open exercise is skipped', async () => {
    await saveWorkout(running)
    renderAt('/tabs/timeline/workout/w1')
    await heading('חתירה')

    fireEvent.click(await cardButton('דלג'))

    await waitFor(() => expect(finishPill()).toBeInTheDocument())
  })

  it('goes away when a set is unticked', async () => {
    const user = userEvent.setup()

    await saveWorkout({ ...running, sections: [{ ...running.sections[0], items: running.sections[0].items.slice(0, 1) }] })
    renderAt('/tabs/timeline/workout/w1')
    await waitFor(() => expect(finishPill()).toBeInTheDocument())

    await user.click(await screen.findByRole('button', { name: 'סקוואט סט 1', pressed: true }))

    await waitFor(() => expect(finishPill()).not.toBeInTheDocument())
  })

  it('is not shown while editing a finished workout', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(26), exercises: [exercise('סקוואט', [done(60, 10)])] }))
    renderAt('/tabs/timeline/workout/w1')
    await heading('סקוואט')

    expect(finishPill()).not.toBeInTheDocument()
  })
})
