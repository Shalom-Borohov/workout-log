import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { chooseFromMenu } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, workout } from '../helpers/workouts'

const NOW = oct(26, 12)

const heavierPress = workout({ id: 'w-1', startedAt: oct(12, 10), exercises: [exercise('לחיצה', [done(30, 8)])] })

const earlier = workout({
  id: 'w0',
  startedAt: oct(19, 10),
  exercises: [exercise('סקוואט', [done(60, 10)]), exercise('לחיצה', [done(20, 8)])],
})

const startWorkoutAt = (startedAt: number) =>
  saveWorkout(
    workout({
      id: 'w1',
      startedAt,
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(65, 10), open(65, 10)]), exercise('לחיצה', [done(25, 8)])],
    }),
  )

async function openFinishSheet() {
  const user = userEvent.setup()

  renderAt('/tabs/timeline/workout/w1')
  await user.click(await screen.findByText('סיום', { selector: 'ion-button' }))

  return within(await sheet())
}

async function sheet() {
  const title = await screen.findByText(/^(סיכום האימון|סיכום)$/, { selector: 'ion-title' })
  const modal = title.closest('ion-modal')

  if (!modal) {
    throw new Error('sheet not found')
  }

  return modal
}

beforeEach(async () => {
  await resetDb()
  await saveWorkout(heavierPress)
  await saveWorkout(earlier)
})

describe('the finish sheet stats line', () => {
  freezeDate(NOW)

  it('shows the length, ticked sets and what improved, as the timeline card will', async () => {
    await startWorkoutAt(oct(26, 11, 4))
    const finishSheet = await openFinishSheet()

    expect(await finishSheet.findByText('56 דק׳ · 2 סטים')).toBeInTheDocument()
    expect(await finishSheet.findByLabelText('שיפור')).toBeInTheDocument()
    expect(finishSheet.getByLabelText('שיא חדש')).toBeInTheDocument()
  })

  it('leaves the minutes out when the length is a guess', async () => {
    await startWorkoutAt(oct(26, 8))
    const finishSheet = await openFinishSheet()

    expect(await finishSheet.findByText('2 סטים')).toBeInTheDocument()
    expect(finishSheet.queryByText(/דק׳/)).not.toBeInTheDocument()
  })

  it('has no stats line when adding to the summary mid-workout', async () => {
    await startWorkoutAt(oct(26, 11, 4))
    renderAt('/tabs/timeline/workout/w1')
    await screen.findByText('סקוואט')
    await chooseFromMenu('הוספה לסיכום')

    const summarySheet = within(await sheet())

    expect(summarySheet.queryByText(/סטים/)).not.toBeInTheDocument()
  })
})
