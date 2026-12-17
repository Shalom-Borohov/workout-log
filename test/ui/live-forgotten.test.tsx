import { screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb, savedWorkout } from '../helpers/db'
import { ionField, ionInput } from '../helpers/ionic'
import { chooseFromMenu, setVisibility } from '../helpers/live'
import { currentPath, renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, workout } from '../helpers/workouts'

const NOW = oct(26, 12)
const OVER_LIMIT_START = oct(26, 8)
const DURATION_LABEL = 'משך (דקות)'

const earlierWorkout = (id: string, routineId: string, minutes: number) => ({
  ...workout({ id, startedAt: oct(19, 10), finishedAt: oct(19, 10, minutes), exercises: [exercise('סקוואט', [done(60, 10)])] }),
  routineId,
})

const startWorkoutAt = (startedAt: number) =>
  saveWorkout(workout({ id: 'w1', startedAt, finishedAt: null, exercises: [exercise('סקוואט', [open(60, 10)])] }))

async function openFinishSheet() {
  const user = userEvent.setup()

  renderAt('/tabs/timeline/workout/w1')
  await user.click(await screen.findByText('סיום', { selector: 'ion-button' }))
  await screen.findByText('סיכום האימון', { selector: 'ion-title' })

  return user
}

async function saveAndLeave(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByText('שמירה', { selector: 'ion-button' }))
  await waitFor(() => expect(currentPath()).toBe('/tabs/timeline/w1'))
}

beforeEach(async () => {
  await resetDb()
})

describe('finishing a forgotten workout', () => {
  freezeDate(NOW)

  it('offers 60 minutes with no earlier workout of the routine, and saves it in one tap', async () => {
    await startWorkoutAt(OVER_LIMIT_START)
    const user = await openFinishSheet()

    expect(screen.getByLabelText(DURATION_LABEL)).toHaveValue(60)
    await saveAndLeave(user)

    expect((await savedWorkout('w1'))?.finishedAt).toBe(oct(26, 9))
  })

  it('offers how long the routine took last time, ignoring other routines', async () => {
    await saveWorkout(earlierWorkout('last', 'r1', 50))
    await saveWorkout({ ...earlierWorkout('other', 'r2', 25), startedAt: oct(22, 10), finishedAt: oct(22, 10, 25) })
    await startWorkoutAt(OVER_LIMIT_START)
    const user = await openFinishSheet()

    await waitFor(() => expect(screen.getByLabelText(DURATION_LABEL)).toHaveValue(50))
    await saveAndLeave(user)

    expect((await savedWorkout('w1'))?.finishedAt).toBe(oct(26, 8, 50))
  })

  it('shows the length above the summary', async () => {
    await startWorkoutAt(OVER_LIMIT_START)
    await openFinishSheet()

    const duration = screen.getByLabelText(DURATION_LABEL)
    const summary = screen.getByLabelText('סיכום האימון')

    expect(duration.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('ends the workout after the minutes typed', async () => {
    await startWorkoutAt(OVER_LIMIT_START)
    const user = await openFinishSheet()

    ionInput(await ionField(DURATION_LABEL), '45')
    await saveAndLeave(user)

    expect((await savedWorkout('w1'))?.finishedAt).toBe(oct(26, 8, 45))
  })

  it('keeps a cleared field empty, shows the length it will save, and saves it', async () => {
    await saveWorkout(earlierWorkout('last', 'r1', 50))
    await startWorkoutAt(OVER_LIMIT_START)
    const user = await openFinishSheet()

    await waitFor(() => expect(screen.getByLabelText(DURATION_LABEL)).toHaveValue(50))
    ionInput(await ionField(DURATION_LABEL), '')

    const field = screen.getByLabelText(DURATION_LABEL)

    expect(field).toHaveValue(null)
    await waitFor(() => expect(field).toHaveAttribute('placeholder', '50'))
    await saveAndLeave(user)

    expect((await savedWorkout('w1'))?.finishedAt).toBe(oct(26, 8, 50))
  })

  it.each([
    ['exactly 3 hours', oct(26, 9)],
    ['a short time', oct(26, 11, 30)],
  ])('does not ask after %s, and ends the workout now', async (_name, startedAt) => {
    await startWorkoutAt(startedAt)
    const user = await openFinishSheet()

    expect(screen.queryByLabelText(DURATION_LABEL)).not.toBeInTheDocument()
    await saveAndLeave(user)

    expect((await savedWorkout('w1'))?.finishedAt).toBe(NOW)
  })

  it('asks when the sheet was left open past 3 hours', async () => {
    await startWorkoutAt(oct(26, 11, 30))
    const user = await openFinishSheet()

    expect(screen.queryByLabelText(DURATION_LABEL)).not.toBeInTheDocument()

    vi.setSystemTime(oct(27, 9))
    await setVisibility('visible')

    expect(await screen.findByLabelText(DURATION_LABEL)).toHaveValue(60)
    await saveAndLeave(user)

    expect((await savedWorkout('w1'))?.finishedAt).toBe(oct(26, 12, 30))
  })

  it('does not ask or finish when adding to the summary mid-workout', async () => {
    await startWorkoutAt(OVER_LIMIT_START)
    const user = userEvent.setup()

    renderAt('/tabs/timeline/workout/w1')
    await chooseFromMenu('הוספה לסיכום')
    await screen.findByText('סיכום', { selector: 'ion-title' })

    expect(screen.queryByLabelText(DURATION_LABEL)).not.toBeInTheDocument()
    ionInput(screen.getByLabelText('סיכום האימון'), 'כתף כואבת')
    await user.click(screen.getByText('שמירה', { selector: 'ion-button' }))

    await waitFor(async () => expect((await savedWorkout('w1'))?.summary).toBe('כתף כואבת'))
    expect((await savedWorkout('w1'))?.finishedAt).toBeNull()
    expect(currentPath()).toBe('/tabs/timeline/workout/w1')
  })
})
