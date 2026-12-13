import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { resetDb, savedWorkout } from '../helpers/db'
import { openOverviewEditing } from '../helpers/live'
import { exercise, oct, open, reps, workout } from '../helpers/workouts'

beforeEach(async () => {
  await resetDb()
  await saveWorkout(
    workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', [open(20, 10), open(20, 10), open(20, 10)], reps(10))] }),
  )
})

it('keeps the weights of the open sets when + raises the reps in the workout editor', async () => {
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  fireEvent.click(await screen.findByRole('button', { name: 'הגדלת חזרות · סקוואט' }))

  await waitFor(async () =>
    expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0].sets).toEqual([open(20, 11), open(20, 11), open(20, 11)]),
  )
})
