import { screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import type { Workout, WorkoutItem } from '../../src/domain/types'
import { resetDb, savedWorkout } from '../helpers/db'
import { buttonByLabel, OPEN_MODAL } from '../helpers/ionic'
import { cardButton, heading, headingButton, restButton, tickSquat } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, workout } from '../helpers/workouts'

const running = (items: WorkoutItem[]): Workout => ({
  ...workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [] }),
  sections: [{ name: 'עיקרי', items }],
})

const squat = (sets = [open(60, 10), open(60, 10), open(60, 10)], skipped = false): WorkoutItem => ({
  id: 'squat',
  exercises: [{ ...exercise('סקוואט', sets), skipped }],
})

const row: WorkoutItem = { id: 'row', exercises: [exercise('חתירה', [open(30, 12)])] }

const finishPill = () => screen.queryByText('סיום האימון', { selector: '.back-to-current-pill' })

async function listRow(name: string) {
  await userEvent.setup().click(await buttonByLabel('כל התרגילים'))
  const label = await screen.findByText(name, { selector: `${OPEN_MODAL} ion-item ion-label, ${OPEN_MODAL} ion-item h2` })
  const item = label.closest('ion-item')

  if (!item) {
    throw new Error(`no list row for ${name}`)
  }

  return within(item)
}

beforeEach(async () => {
  await resetDb()
})

describe('skipping the rest of an exercise', () => {
  it('offers to skip the other sets once one is ticked, moves on, and says so on the card', async () => {
    await saveWorkout(running([squat(), row]))
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    expect(await cardButton('דלג')).toBeInTheDocument()
    await tickSquat(user, 1)
    await user.click(await cardButton('דלג על שאר הסטים'))
    await heading('חתירה')

    await user.click(screen.getByText('הקודם', { selector: 'ion-button' }))
    await heading('סקוואט')

    expect(screen.getByText('דילגת על שאר הסטים')).toBeInTheDocument()
    expect(await cardButton('בטל דילוג')).toBeInTheDocument()
  })

  it('shows how many sets were done in the list, and those sets on the finished page', async () => {
    const skipped = running([squat([done(60, 10), done(60, 8), open(60, 8)], true), row])

    await saveWorkout(skipped)
    const { unmount } = renderAt('/tabs/timeline/workout/w1')
    await heading('חתירה')
    const squatRow = await listRow('סקוואט')

    expect(squatRow.getByText('דילגת')).toBeInTheDocument()
    expect(squatRow.getByText('סטים שנעשו: 2 מתוך 3')).toBeInTheDocument()

    unmount()
    await saveWorkout({ ...skipped, finishedAt: oct(26, 11) })
    renderAt('/tabs/timeline/w1')

    expect(await screen.findByText('60 ק״ג × 10, 8')).toBeInTheDocument()
    expect(screen.queryByText('דילגת')).not.toBeInTheDocument()
  })

  it('shows only דילגת in the list when nothing was ticked', async () => {
    await saveWorkout(running([squat(undefined, true), row]))
    renderAt('/tabs/timeline/workout/w1')
    await heading('חתירה')
    const squatRow = await listRow('סקוואט')

    expect(squatRow.getByText('דילגת')).toBeInTheDocument()
    expect(squatRow.queryByText(/סטים שנעשו/)).not.toBeInTheDocument()
  })

  it('counts both exercises of a pair in the list, and each one alone on the finished page', async () => {
    const pair: WorkoutItem = {
      id: 'pair',
      exercises: [
        { ...exercise('כפיפת מרפק', [done(12, 10), done(12, 10), open(12, 10)]), skipped: true },
        { ...exercise('פשיטת מרפק', [open(15, 10), open(15, 10), open(15, 10)]), skipped: true },
      ],
    }

    await saveWorkout(running([pair, row]))
    const { unmount } = renderAt('/tabs/timeline/workout/w1')
    await heading('חתירה')

    expect((await listRow('כפיפת מרפק + פשיטת מרפק')).getByText('סטים שנעשו: 2 מתוך 6')).toBeInTheDocument()

    unmount()
    await saveWorkout({ ...running([pair, row]), finishedAt: oct(26, 11) })
    renderAt('/tabs/timeline/w1')

    expect(await screen.findByText('12 ק״ג × 10, 10')).toBeInTheDocument()
    expect(screen.getByText('דילגת')).toBeInTheDocument()
  })

  it('disables the button once every set is ticked', async () => {
    await saveWorkout(running([squat([done(60, 10), done(60, 10)], true)]))
    renderAt('/tabs/timeline/workout/w1')
    await heading('סקוואט')

    expect(await headingButton('בטל סימון')).toBeInTheDocument()
    expect(await cardButton('דלג על שאר הסטים')).toHaveProperty('disabled', true)
    expect(screen.queryByText('דילגת על שאר הסטים')).not.toBeInTheDocument()
  })

  it('takes the exercise up again when a set is ticked on it', async () => {
    await saveWorkout(running([squat([done(60, 10), open(60, 10), open(60, 10)], true)]))
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')
    await heading('סקוואט')
    await waitFor(() => expect(finishPill()).toBeInTheDocument())

    await tickSquat(user, 2)

    await waitFor(() => expect(finishPill()).not.toBeInTheDocument())
    expect(restButton()).toBeInTheDocument()
    expect(await cardButton('דלג על שאר הסטים')).toBeInTheDocument()
    await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0].skipped).toBe(false))
  })
})
