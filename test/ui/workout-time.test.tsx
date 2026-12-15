import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveRecord, saveWorkout } from '../../src/data/repo'
import { MINUTE_MS } from '../../src/domain/time'
import { freezeDate } from '../helpers/clock'
import { resetDb, savedWorkout } from '../helpers/db'
import { ionField, ionInput } from '../helpers/ionic'
import { renderAt } from '../helpers/renderAt'
import { activity, done, exercise, oct, workout } from '../helpers/workouts'

const STRAY_SECONDS_MS = 37_000

const SECONDS_ROUNDED_DOWN_MS = 20_000

const startedAt = oct(24, 18) + STRAY_SECONDS_MS

const finishedAt = startedAt + 45 * MINUTE_MS

const squat = workout({ id: 'w1', startedAt, finishedAt, exercises: [exercise('סקוואט', [done(60, 10)])] })

const timeRow = () => screen.findByText(/45 דק׳/, { selector: '.workout-overview' })

const inSheet = (text: string) => screen.getByText(text, { selector: 'ion-modal ion-button' })

async function openTimeSheet() {
  renderAt('/tabs/timeline/w1')
  fireEvent.click(await timeRow())
  await screen.findByText('זמן האימון', { selector: 'ion-modal ion-title' })
}

describe('correcting a finished workout\'s time', () => {
  beforeEach(resetDb)
  freezeDate(oct(26, 12))

  it('saves a new length, keeps the start to the second and shows it on the page', async () => {
    await saveWorkout(squat)
    await openTimeSheet()

    ionInput(await ionField('משך (דקות)'), '50')
    fireEvent.click(inSheet('שמירה'))

    await waitFor(async () => expect(await savedWorkout('w1')).toMatchObject({ startedAt, finishedAt: startedAt + 50 * MINUTE_MS }))
    expect(await screen.findByText(/50 דק׳/, { selector: '.workout-overview' })).toBeInTheDocument()
  })

  it('moves the workout to a new date and keeps its length', async () => {
    await saveWorkout(squat)
    await openTimeSheet()

    ionInput(await ionField('תאריך'), '2026-10-22')
    fireEvent.click(inSheet('שמירה'))

    await waitFor(async () => expect(await savedWorkout('w1')).toMatchObject({ startedAt: oct(22, 18), finishedAt: oct(22, 18, 45) }))
  })

  it('blocks a length over 180 minutes or one that ends after now, with its note', async () => {
    await saveWorkout(squat)
    await openTimeSheet()

    ionInput(await ionField('משך (דקות)'), '181')
    expect(await screen.findByText('משך האימון עד 180 דקות')).toBeInTheDocument()
    expect(inSheet('שמירה')).toHaveProperty('disabled', true)

    ionInput(await ionField('תאריך'), '2026-10-26')
    ionInput(await ionField('משך (דקות)'), '1')
    await waitFor(() => expect(screen.queryByText('משך האימון עד 180 דקות')).toBeNull())
    expect(await screen.findByText('שעת ההתחלה צריכה להיות בעבר')).toBeInTheDocument()
    expect(inSheet('שמירה')).toHaveProperty('disabled', true)
  })

  it('opens a workout longer than 180 minutes with its length, and waits until it is shortened', async () => {
    await saveWorkout({ ...squat, finishedAt: startedAt + 1855 * MINUTE_MS })
    renderAt('/tabs/timeline/w1')
    fireEvent.click(await screen.findByText(/1855 דק׳/, { selector: '.workout-overview' }))

    expect(await ionField('משך (דקות)')).toHaveValue('1855')
    expect(await screen.findByText('משך האימון עד 180 דקות')).toBeInTheDocument()
    expect(inSheet('שמירה')).toHaveProperty('disabled', true)
  })

  it('saves the length shown in the sheet, not the stored seconds', async () => {
    await saveWorkout({ ...squat, finishedAt: startedAt + 180 * MINUTE_MS + SECONDS_ROUNDED_DOWN_MS })
    renderAt('/tabs/timeline/w1')
    fireEvent.click(await screen.findByText(/180 דק׳/, { selector: '.workout-overview' }))
    await screen.findByText('זמן האימון', { selector: 'ion-modal ion-title' })

    ionInput(await ionField('תאריך'), '2026-10-22')
    fireEvent.click(inSheet('שמירה'))

    await waitFor(async () => expect(await savedWorkout('w1')).toMatchObject({ finishedAt: oct(22, 18) + 180 * MINUTE_MS }))
  })

  it('checks the end against now with the start it keeps to the second', async () => {
    await saveWorkout({ ...squat, startedAt: oct(26, 11) + STRAY_SECONDS_MS, finishedAt: oct(26, 11, 45) + STRAY_SECONDS_MS })
    renderAt('/tabs/timeline/w1')
    fireEvent.click(await screen.findByText(/45 דק׳/, { selector: '.workout-overview' }))
    await screen.findByText('זמן האימון', { selector: 'ion-modal ion-title' })

    ionInput(await ionField('משך (דקות)'), '60')

    await waitFor(() => expect(inSheet('שמירה')).toHaveProperty('disabled', true))
  })

  it('changes nothing on ביטול', async () => {
    await saveWorkout(squat)
    await openTimeSheet()

    ionInput(await ionField('משך (דקות)'), '50')
    fireEvent.click(inSheet('ביטול'))

    await waitFor(() => expect(screen.queryByText('זמן האימון', { selector: 'ion-modal ion-title' })).toBeNull())
    expect(await savedWorkout('w1')).toMatchObject({ startedAt, finishedAt })
  })

  it('opens an activity\'s own sheet from the row', async () => {
    await saveRecord(activity({ id: 'a1', startedAt: oct(24, 19) }))
    renderAt('/tabs/timeline/a1')

    fireEvent.click(await screen.findByText(/60 דק׳$/, { selector: '.workout-overview' }))

    expect(await screen.findByLabelText('שם הפעילות')).toHaveValue('אגרוף תאילנדי')
  })
})
