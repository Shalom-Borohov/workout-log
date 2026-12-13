import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { setExerciseArea } from '../../src/data/exerciseAreas'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { firstSectionNames, firstSectionRoutineNames, resetDb } from '../helpers/db'
import { openOverviewEditing } from '../helpers/live'
import { exercisePicker } from '../helpers/picker'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, reps, routine, workout } from '../helpers/workouts'

const pressRoutine = routine('r1', 'אימון גוף מלא', [[{ name: 'לחיצת חזה', target: reps(10) }]])

beforeEach(async () => {
  await resetDb()
  await setExerciseArea('לחיצת חזה', 'chest')
  await saveWorkout(workout({ id: 'prev', startedAt: oct(22), exercises: [exercise('דדליפט', [done(80, 8)], reps(8))] }))
})

async function pickReplacement() {
  fireEvent.click(await screen.findByText('החלפת תרגיל'))
  fireEvent.click(await (await exercisePicker()).findByText('דדליפט'))
}

async function expectAreasUnmoved() {
  expect(await db.exerciseAreas.get('לחיצת חזה')).toEqual({ name: 'לחיצת חזה', area: 'chest' })
  expect(await db.exerciseAreas.get('דדליפט')).toBeUndefined()
}

it('replacing an exercise in the routine editor moves no body area', async () => {
  await saveRoutine(pressRoutine)
  renderAt('/tabs/routines/r1')
  fireEvent.click(await screen.findByText('לחיצת חזה', { selector: 'h2' }))

  await pickReplacement()

  await waitFor(async () => expect(await firstSectionRoutineNames('r1')).toEqual(['דדליפט']))
  await expectAreasUnmoved()
})

it('replacing an exercise in a workout moves no body area', async () => {
  await saveWorkout(workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('לחיצת חזה', [open(40, 10)])] }))
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('לחיצת חזה', { selector: 'ion-modal ion-item ion-label' }))

  await pickReplacement()

  await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['דדליפט']))
  await expectAreasUnmoved()
})
