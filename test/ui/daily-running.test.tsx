import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { currentPath, renderAt } from '../helpers/renderAt'
import { dailyRoutine, done, exercise, oct, open, reps, workout } from '../helpers/workouts'

const drills = { ...dailyRoutine('d1', 'חטיפי תנועה', [[{ name: 'גשר ישבן', target: reps(15) }]]), createdAt: oct(20) }

describe('a running workout on the daily tab', () => {
  beforeEach(async () => {
    await resetDb()
    await saveRoutine(drills)
    await saveWorkout(workout({ id: 'w1', startedAt: oct(26, 8), finishedAt: null, exercises: [exercise('סקוואט', [done(60, 12), open(60, 12)])] }))
  })
  freezeDate(oct(26, 12))

  it('counts as a workout on its day, which opens the sheet instead of logging the drill, and the sheet goes back into it', async () => {
    renderAt('/tabs/daily')

    fireEvent.click(await screen.findByRole('button', { name: 'יום ב׳ 26.10, אימון' }))

    expect(await screen.findByText('אימונים ופעילויות')).toBeInTheDocument()
    expect(await db.dailyLogs.count()).toBe(0)
    expect(screen.getByText('אימון בתהליך', { exact: false, selector: 'ion-modal p' })).toBeInTheDocument()

    fireEvent.click(screen.getByText('אימון גוף מלא', { selector: 'ion-modal h2' }))

    await waitFor(() => expect(currentPath()).toBe('/tabs/daily/workout/w1'))
  })
})
