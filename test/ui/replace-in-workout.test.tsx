import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { saveWorkout } from '../../src/data/repo'
import type { WorkoutExercise } from '../../src/domain/types'
import { firstSectionNames, resetDb, savedWorkout } from '../helpers/db'
import { buttonByLabel, ionChange, ionEvent } from '../helpers/ionic'
import { heading, openOverviewEditing } from '../helpers/live'
import { exercisePicker } from '../helpers/picker'
import { renderAt } from '../helpers/renderAt'
import { userEvent } from '@testing-library/user-event'
import { done, exercise, oct, open, reps, seconds, workout } from '../helpers/workouts'

beforeEach(async () => {
  await resetDb()
  await saveWorkout(workout({ id: 'prev', startedAt: oct(22), exercises: [exercise('דדליפט', [done(80, 8), done(80, 6)], reps(8))] }))

  await saveWorkout(
    workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
    }),
  )
})

it('keeps a ticked set on the replaced exercise and starts the new one after it, on the card and in its sheet', async () => {
  const user = await openOverviewEditing()

  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))
  fireEvent.click(await screen.findByText('החלפת תרגיל'))
  fireEvent.click(await (await exercisePicker()).findByText('דדליפט'))

  await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['סקוואט', 'דדליפט', 'לחיצת חזה']))
  const items = (await savedWorkout('w1'))?.sections[0].items
  expect(items?.[0].exercises[0].sets).toEqual([done(60, 10)])
  expect(items?.[1].exercises[0].sets).toEqual([open(80, 8)])
  await waitFor(() => expect(screen.getByLabelText('שם התרגיל')).toHaveValue('דדליפט'))
  expect(await heading('דדליפט')).toBeInTheDocument()
})

it('starts the new exercise at its first set even when a ticked set was chosen on the card', async () => {
  await saveWorkout(
    workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(60, 10), done(60, 10), open(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
    }),
  )
  const user = userEvent.setup()
  renderAt('/tabs/timeline/workout/w1')
  await user.click(await screen.findByText('סט 2'))
  await screen.findByLabelText('סקוואט סט 2 משקל')
  await user.click(await buttonByLabel('כל התרגילים'))
  await user.click(await screen.findByText('עריכה', { selector: 'ion-modal ion-button' }))

  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))
  fireEvent.click(await screen.findByText('החלפת תרגיל'))
  fireEvent.click(await (await exercisePicker()).findByText('דדליפט'))

  expect(await screen.findByLabelText('דדליפט סט 1 משקל')).toBeInTheDocument()
})

const switchUnit = async (unitName: string, exerciseIndex = 0) =>
  ionChange((await screen.findAllByText(unitName, { selector: 'ion-modal ion-segment-button ion-label' }))[exerciseIndex], unitName === 'שניות' ? 'seconds' : 'reps')

const completedMarks = () => document.querySelectorAll('ion-modal ion-icon[aria-label="הושלם"]')

it('splits an exercise switched to time at its ticked sets, and switching back in the same sheet undoes it', async () => {
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות')

  await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items).toHaveLength(3))
  const items = (await savedWorkout('w1'))?.sections[0].items
  expect(items?.[0]).toMatchObject({ exercises: [{ target: reps(10), sets: [done(60, 10)] }], replacedBy: { id: 'i0', sets: 2 } })
  expect(items?.[1]).toMatchObject({ id: 'i0', exercises: [{ name: 'סקוואט', target: seconds(10), sets: [open(null, 10)] }] })
  expect(completedMarks()).toHaveLength(1)

  await switchUnit('חזרות')

  await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['סקוואט', 'לחיצת חזה']))
  expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0]).toMatchObject({ target: reps(10), sets: [done(60, 10), open(60, 10)] })
  expect(completedMarks()).toHaveLength(0)
})

it('shows the switched unit when the split leaves only the switched exercise of a pair', async () => {
  const pair = workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [] })
  const items = [{ id: 'i0', exercises: [exercise('מתח', [done(null, 6), done(null, 6)], reps(6)), exercise('סקוואט', [done(60, 10), open(60, 10)])] }]
  await saveWorkout({ ...pair, sections: [{ name: 'עיקרי', items }] })
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('מתח + סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות', 1)

  expect(await screen.findByRole('button', { name: 'הגדלת שניות · סקוואט' })).toBeInTheDocument()
})

it('shows seconds, not the dropped partner\'s minutes, when the split leaves only the switched exercise', async () => {
  const pair = workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [] })
  const items = [{ id: 'i0', exercises: [exercise('פלאנק', [done(null, 60), done(null, 60)], seconds(60)), exercise('סקוואט', [done(60, 10), open(60, 10)])] }]
  await saveWorkout({ ...pair, sections: [{ name: 'עיקרי', items }] })
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('פלאנק + סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות', 1)

  expect(await screen.findByRole('button', { name: 'הגדלת שניות · סקוואט' })).toBeInTheDocument()
})

it('starts the switched exercise at its first set when an open set was chosen on the card', async () => {
  await saveWorkout(
    workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(60, 10), open(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
    }),
  )
  const user = userEvent.setup()
  renderAt('/tabs/timeline/workout/w1')
  await user.click(await screen.findByText('סט 2'))
  await screen.findByLabelText('סקוואט סט 2 משקל')
  await user.click(await buttonByLabel('כל התרגילים'))
  await user.click(await screen.findByText('עריכה', { selector: 'ion-modal ion-button' }))
  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות')

  await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items).toHaveLength(3))
  expect(await screen.findByLabelText('סקוואט סט 1 שנ׳')).toBeInTheDocument()
  expect(screen.queryByLabelText('סקוואט סט 2 שנ׳')).not.toBeInTheDocument()
})

const savePair = (first: WorkoutExercise, second: WorkoutExercise) =>
  saveWorkout({ ...workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [] }), sections: [{ name: 'עיקרי', items: [{ id: 'i0', exercises: [first, second] }] }] })

const savedItemNames = async () => (await savedWorkout('w1'))?.sections[0].items.map((item) => item.exercises.map(({ name }) => name))

it('undoes the split when the switched exercise goes back, even after its partner switched unit in the same sheet', async () => {
  await savePair(exercise('סקוואט', [done(60, 10), open(60, 10)]), exercise('מתח', [open(null, 6), open(null, 6)], reps(6)))
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('סקוואט + מתח', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות')
  await waitFor(async () => expect(await savedItemNames()).toEqual([['סקוואט'], ['סקוואט', 'מתח']]))
  await switchUnit('שניות', 1)
  await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items[1].exercises[1].target).toEqual(seconds(6)))
  await switchUnit('חזרות')

  await waitFor(async () => expect(await savedItemNames()).toEqual([['סקוואט', 'מתח']]))
  expect((await savedWorkout('w1'))?.sections[0].items[0].exercises.map(({ target }) => target)).toEqual([reps(10), reps(6)])
})

it('keeps the split when the pair is turned off after the switch', async () => {
  await savePair(exercise('מתח', [open(null, 6), open(null, 6)], reps(6)), exercise('סקוואט', [done(60, 10), open(60, 10)]))
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('מתח + סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות', 1)
  await waitFor(async () => expect(await savedItemNames()).toEqual([['סקוואט'], ['מתח', 'סקוואט']]))
  ionEvent(await screen.findByText('זוג', { selector: 'ion-toggle' }), 'ionChange', { checked: false })

  await waitFor(async () => expect(await savedItemNames()).toEqual([['סקוואט'], ['מתח']]))
})

it('keeps an amount change made after a split whose save failed', async () => {
  const put = vi.spyOn(db.workouts, 'put').mockRejectedValueOnce(new DOMException('Connection lost', 'UnknownError'))
  const user = await openOverviewEditing()
  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות')
  await waitFor(() => {
    expect(put).toHaveBeenCalled()
    expect(completedMarks()).toHaveLength(0)
  })
  await user.click(await screen.findByRole('button', { name: 'הגדלת חזרות · סקוואט' }))

  await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0].sets).toEqual([done(60, 10), open(60, 11)]))
})

it('starts the switched exercise at its first set even when a ticked set was chosen on the card, and an undo shows the chosen set again', async () => {
  await saveWorkout(
    workout({
      id: 'w1',
      startedAt: oct(26),
      finishedAt: null,
      exercises: [exercise('סקוואט', [done(60, 10), open(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
    }),
  )
  const user = userEvent.setup()
  renderAt('/tabs/timeline/workout/w1')
  await user.click(await screen.findByText('סט 1'))
  await screen.findByLabelText('סקוואט סט 1 משקל')
  await user.click(await buttonByLabel('כל התרגילים'))
  await user.click(await screen.findByText('עריכה', { selector: 'ion-modal ion-button' }))
  await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))

  await switchUnit('שניות')

  await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items).toHaveLength(3))
  expect(await screen.findByLabelText('סקוואט סט 1 שנ׳')).toBeInTheDocument()

  await switchUnit('חזרות')

  await waitFor(async () => expect((await savedWorkout('w1'))?.sections[0].items).toHaveLength(2))
  expect(await screen.findByLabelText('סקוואט סט 1 משקל')).toBeInTheDocument()
  expect(screen.queryByLabelText('סקוואט סט 1 שנ׳')).not.toBeInTheDocument()
})
