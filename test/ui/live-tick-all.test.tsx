import { screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import type { SetLog } from '../../src/domain/types'
import { freezeDate } from '../helpers/clock'
import { resetDb, savedWorkout } from '../helpers/db'
import { heading, restButton, tickSquat, headingButton } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, workout } from '../helpers/workouts'

const squatThenRow = (finishedAt: number | null = null) =>
  workout({
    id: 'w1',
    startedAt: oct(26),
    finishedAt,
    exercises: [exercise('סקוואט', [open(60, 10), open(62, 8), open(64, 6)]), exercise('חתירה', [open(30, 12)])],
  })

const squatOnly = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [open(60, 10), open(62, 8), open(64, 6)])],
})

const squatDoneThenRow = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [done(60, 10), done(62, 8), done(64, 6)]), exercise('חתירה', [open(30, 12)])],
})

const squatThenSkippedRow = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [open(60, 10)]), { ...exercise('חתירה', [open(30, 12)]), skipped: true }],
})

const previousButton = async () => {
  const button = screen.getByText('הקודם', { selector: 'ion-button' })

  await waitFor(() => expect(button).not.toHaveClass('button-disabled'))

  return button
}

const storedSets =async (item: number): Promise<SetLog[] | undefined> =>
  (await savedWorkout('w1'))?.sections[0].items[item].exercises[0].sets

beforeEach(async () => {
  await resetDb()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('סמן הכל', () => {
  freezeDate(oct(26, 9, 30))

  it('ticks every set of the exercise, keeps the numbers, starts a rest and moves on', async () => {
    await saveWorkout(squatThenRow())
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await heading('סקוואט')
    await user.click(await headingButton('סמן הכל'))

    expect(await heading('חתירה')).toBeInTheDocument()
    expect(restButton()).not.toBeNull()
    expect(await storedSets(0)).toEqual([done(60, 10), done(62, 8), done(64, 6)])
  })

  it('on the last open exercise starts no rest and stops the running one', async () => {
    await saveWorkout(squatOnly)
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await tickSquat(user, 1)
    expect(restButton()).not.toBeNull()
    await user.click(await headingButton('סמן הכל'))

    await waitFor(() => expect(restButton()).toBeNull())
    expect(await headingButton('בטל סימון')).toBeInTheDocument()
  })

  it('בטל סימון right after it brings back only the ticks from before, and leaves the rest running', async () => {
    await saveWorkout(squatThenRow())
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await tickSquat(user, 1)
    await user.click(await headingButton('סמן הכל'))
    await heading('חתירה')
    await user.click(await previousButton())
    await user.click(await headingButton('בטל סימון'))

    expect(await headingButton('סמן הכל')).toBeInTheDocument()
    expect(await heading('סקוואט')).toBeInTheDocument()
    expect(restButton()).not.toBeNull()
    expect(await storedSets(0)).toEqual([done(60, 10), open(62, 8), open(64, 6)])
  })

  it('בטל סימון still brings back the ticks from before after another exercise was ticked with סמן הכל', async () => {
    await saveWorkout(squatThenRow())
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await tickSquat(user, 1)
    await user.click(await headingButton('סמן הכל'))
    await heading('חתירה')
    await user.click(await headingButton('סמן הכל'))
    await headingButton('בטל סימון')
    await user.click(await previousButton())
    await heading('סקוואט')
    await user.click(await headingButton('בטל סימון'))

    await waitFor(async () => expect(await storedSets(0)).toEqual([done(60, 10), open(62, 8), open(64, 6)]))
  })

  it('בטל סימון unticks every set once the exercise was changed after סמן הכל', async () => {
    await saveWorkout(squatThenRow(oct(26, 11)))
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await tickSquat(user, 1)
    await user.click(await headingButton('סמן הכל'))
    await user.click(await screen.findByRole('button', { name: 'סקוואט סט 3', pressed: true }))
    await tickSquat(user, 3)
    await user.click(await headingButton('בטל סימון'))

    await waitFor(async () => expect(await storedSets(0)).toEqual([open(60, 10), open(62, 8), open(64, 6)]))
  })

  it('בטל סימון on an exercise ticked set by set unticks every set', async () => {
    await saveWorkout(squatDoneThenRow)
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await heading('חתירה')
    await user.click(await previousButton())
    await user.click(await headingButton('בטל סימון'))

    await waitFor(async () => expect(await storedSets(0)).toEqual([open(60, 10), open(62, 8), open(64, 6)]))
  })

  it('un-skips a skipped exercise and ticks it', async () => {
    await saveWorkout(squatThenSkippedRow)
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await heading('סקוואט')
    await user.click(screen.getByText('הבא', { selector: 'ion-button' }))
    await heading('חתירה')
    await user.click(await headingButton('סמן הכל'))

    await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items[1].exercises[0].skipped).toBe(false))
    expect(await storedSets(1)).toEqual([done(30, 12)])
  })

  it('in עריכה ticks and unticks without a rest or a move', async () => {
    await saveWorkout(squatThenRow(oct(26, 11)))
    const user = userEvent.setup()
    renderAt('/tabs/timeline/workout/w1')

    await heading('סקוואט')
    await user.click(await headingButton('סמן הכל'))

    expect(await headingButton('בטל סימון')).toBeInTheDocument()
    expect(await heading('סקוואט')).toBeInTheDocument()
    expect(restButton()).toBeNull()
    await waitFor(async () => expect(await storedSets(0)).toEqual([done(60, 10), done(62, 8), done(64, 6)]))

    await user.click(await headingButton('בטל סימון'))

    await waitFor(async () => expect(await storedSets(0)).toEqual([open(60, 10), open(62, 8), open(64, 6)]))
  })
})
