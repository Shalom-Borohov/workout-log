import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { MINUTE_MS } from '../../src/domain/time'
import { freezeDate } from '../helpers/clock'
import { resetDb, savedWorkout } from '../helpers/db'
import { alertPresented, buttonByLabel, ionChange, ionElement, ionEvent, ionField, ionInput, OPEN_MODAL, toasts } from '../helpers/ionic'
import { openOverviewEditing } from '../helpers/live'
import { addPicked, exercisePicker, pickerRows, pickerSearch } from '../helpers/picker'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, reps, routine, seconds, workout } from '../helpers/workouts'

const session = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [
    exercise('סקוואט', [done(60, 10), open(60, 10)]),
    exercise('לחיצת חזה', [open(40, 10), open(40, 10)]),
    exercise('חתירה', [open(30, 12), open(30, 12)]),
  ],
})

const savedNames = async () =>
  (await savedWorkout('w1'))?.sections.map((section) => section.items.map((item) => item.exercises.map((itemExercise) => itemExercise.name).join(' + ')))

const modalElement = (selector: string) => ionElement(selector, OPEN_MODAL)

describe('overview editing', () => {
  beforeEach(async () => {
    await resetDb()
    await saveWorkout(session)
  })

  it('adds a new exercise to a section from the picker and opens it for editing', async () => {
    await openOverviewEditing()

    fireEvent.click(await screen.findByText('הוספת תרגיל', { selector: 'ion-label' }))
    fireEvent.click(await (await exercisePicker()).findByText('תרגיל חדש'))

    await waitFor(async () => expect(await savedNames()).toEqual([['סקוואט', 'לחיצת חזה', 'חתירה', 'תרגיל חדש']]))

    const added = (await savedWorkout('w1'))?.sections[0].items[3].exercises[0]

    expect(added?.sets).toEqual([open(null, 10), open(null, 10)])
    expect(await screen.findByLabelText('שם התרגיל')).toHaveValue('תרגיל חדש')
  })

  it('names the new exercise after the search', async () => {
    await openOverviewEditing()

    fireEvent.click(await screen.findByText('הוספת תרגיל', { selector: 'ion-label' }))
    ionInput(await pickerSearch(), '  פולאובר ')
    fireEvent.click(await (await exercisePicker()).findByText('תרגיל חדש: פולאובר'))

    await waitFor(async () => expect(await savedNames()).toEqual([['סקוואט', 'לחיצת חזה', 'חתירה', 'פולאובר']]))
    expect(await screen.findByLabelText('שם התרגיל')).toHaveValue('פולאובר')
  })

  it('keeps the default name when the search is blank', async () => {
    await openOverviewEditing()

    fireEvent.click(await screen.findByText('הוספת תרגיל', { selector: 'ion-label' }))
    ionInput(await pickerSearch(), '   ')
    fireEvent.click(await (await exercisePicker()).findByText('תרגיל חדש'))

    await waitFor(async () => expect(await savedNames()).toEqual([['סקוואט', 'לחיצת חזה', 'חתירה', 'תרגיל חדש']]))
  })

  it('renames an exercise through the item editor, keeping its sets', async () => {
    const user = await openOverviewEditing()

    await user.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))
    ionChange(await ionField('שם התרגיל'), 'סקוואט גביע')

    await waitFor(async () => expect(await savedNames()).toEqual([['סקוואט גביע', 'לחיצת חזה', 'חתירה']]))
    expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0].sets).toEqual([done(60, 10), open(60, 10)])
    expect(screen.queryByText('משקל התחלתי (ק״ג)')).not.toBeInTheDocument()
  })

  it('deletes the current exercise and moves on to the next one', async () => {
    await openOverviewEditing()
    const asked = alertPresented()

    fireEvent.click(await screen.findByLabelText('מחיקת סקוואט'))
    await asked
    fireEvent.click(screen.getByText('מחיקה', { selector: '.alert-button-inner' }))

    await waitFor(async () => expect(await savedNames()).toEqual([['לחיצת חזה', 'חתירה']]))
    expect(await screen.findByText('לחיצת חזה', { selector: 'h1' })).toBeInTheDocument()
    expect(screen.getByText('עיקרי · 1 מתוך 2')).toBeInTheDocument()
  })

  it('reorders within a section and keeps showing the current exercise', async () => {
    await openOverviewEditing()

    ionEvent(await modalElement('ion-reorder-group'), 'ionReorderEnd', { from: 0, to: 2, complete: () => {} })

    await waitFor(async () => expect(await savedNames()).toEqual([['לחיצת חזה', 'חתירה', 'סקוואט']]))
    expect(screen.getByText('סקוואט', { selector: 'h1' })).toBeInTheDocument()
    expect(screen.getByText('עיקרי · 3 מתוך 3')).toBeInTheDocument()
  })

  it('a deleted exercise does not carry its selected set over to the next one', async () => {
    await saveWorkout(
      workout({
        id: 'w1',
        startedAt: oct(26),
        finishedAt: null,
        exercises: [
          exercise('סקוואט', [open(60, 10), open(60, 10)]),
          exercise('לחיצת חזה', [open(40, 10), open(40, 10), open(40, 10)]),
        ],
      }),
    )
    renderAt('/tabs/timeline/workout/w1')
    fireEvent.click((await screen.findAllByText('סט 2', { selector: '.set-select .set-title' }))[0])
    fireEvent.click(await buttonByLabel('כל התרגילים'))
    fireEvent.click(await screen.findByText('עריכה', { selector: 'ion-modal ion-button' }))

    fireEvent.click(await screen.findByLabelText('מחיקת סקוואט'))

    expect(await screen.findByText('לחיצת חזה', { selector: 'h1' })).toBeInTheDocument()
    expect(document.querySelector('.set-row-current .current-title')).toHaveTextContent('סט 1')
  })

  it('deletes from the item editor', async () => {
    const user = await openOverviewEditing()

    await user.click(await screen.findByText('חתירה', { selector: 'ion-modal ion-item ion-label' }))
    fireEvent.click(await screen.findByText('מחיקת התרגיל'))

    await waitFor(async () => expect(await savedNames()).toEqual([['סקוואט', 'לחיצת חזה']]))
  })
})

describe('adding an existing exercise', () => {
  freezeDate(oct(26, 12))

  beforeEach(async () => {
    await resetDb()
    await saveWorkout(session)
    await saveRoutine(routine('r1', 'אימון גוף מלא', [[{ name: 'פלאנק', target: seconds(30) }]]))

    await saveWorkout(
      workout({
        id: 'prev',
        startedAt: oct(22),
        exercises: [{ ...exercise('דדליפט', [done(80, 8), done(80, 6)], reps(8)), tip: 'גב ישר' }, exercise('מתח', [done(null, 8)])],
      }),
    )
  })

  it('lists done exercises with their last date before routine ones, and filters by search', async () => {
    await openOverviewEditing()

    fireEvent.click(await screen.findByText('הוספת תרגיל', { selector: 'ion-label' }))

    await waitFor(async () => expect(await pickerRows()).toEqual(['תרגיל חדש', 'דדליפט 22.10', 'מתח 22.10', 'פלאנק']))
    ionInput(await pickerSearch(), ' דד ')
    await waitFor(async () => expect(await pickerRows()).toEqual(['תרגיל חדש: דד', 'דדליפט 22.10']))
  })

  it('adds the picked exercise with its target, tip and last sets, without opening the editor', async () => {
    await openOverviewEditing()

    fireEvent.click(await screen.findByText('הוספת תרגיל', { selector: 'ion-label' }))
    await addPicked('דדליפט')

    await waitFor(async () => expect(await savedNames()).toEqual([['סקוואט', 'לחיצת חזה', 'חתירה', 'דדליפט']]))
    expect((await savedWorkout('w1'))?.sections[0].items[3].exercises[0]).toEqual({
      ...exercise('דדליפט', [open(80, 8), open(80, 6)], reps(8)),
      tip: 'גב ישר',
    })
    await waitFor(() => expect(document.querySelector('ion-modal ion-searchbar')).toBeNull())
    expect(screen.queryByLabelText('שם התרגיל')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('סיום', { selector: 'ion-modal ion-button' }))
    fireEvent.click(await screen.findByText('דדליפט', { selector: 'ion-modal ion-item ion-label' }))

    expect(await screen.findByText('דדליפט', { selector: 'h1' })).toBeInTheDocument()
  })
})

describe('saving the workout as a routine', () => {
  beforeEach(async () => {
    await resetDb()
    await saveWorkout(session)
    await saveRoutine(routine('r1', 'אימון גוף מלא', [[{ name: 'סקוואט', target: reps(12), weight: 50 }]], 3))
  })

  it('updates the routine it came from', async () => {
    await openOverviewEditing()

    fireEvent.click(await screen.findByText('עדכון אימון גוף מלא'))

    await waitFor(async () =>
      expect((await db.routines.get('r1'))?.sections).toEqual([
        {
          id: 'r1-s1',
          name: 'עיקרי',
          sets: 2,
          items: [
            { id: 'i0', sets: null, exercises: [{ name: 'סקוואט', target: reps(10), weight: 50, tip: '' }] },
            { id: 'i1', sets: null, exercises: [{ name: 'לחיצת חזה', target: reps(10), weight: null, tip: '' }] },
            { id: 'i2', sets: null, exercises: [{ name: 'חתירה', target: reps(10), weight: null, tip: '' }] },
          ],
        },
      ]),
    )
    expect((await db.routines.get('r1'))?.name).toBe('אימון גוף מלא')
    await waitFor(() => expect(toasts()).toContain('האימון עודכן'))
  })

  it('keeps the version from a minute ago when updating, and adds nothing on a second tap', async () => {
    const before = routine('r1', 'אימון גוף מלא', [[{ name: 'סקוואט', target: reps(12), weight: 50 }]])
    const minuteOld = routine('r1', 'אימון גוף מלא', [[{ name: 'מתח', target: reps(8) }]])
    const first = { number: 1, changedAt: oct(1), sections: before.sections }
    const minuteAgo = Date.now() - MINUTE_MS

    await saveRoutine({ ...minuteOld, history: { number: 2, changedAt: minuteAgo, open: true, others: [first] } })
    await openOverviewEditing()
    const updated = await screen.findByText('עדכון אימון גוף מלא')
    const shownBefore = toasts().length

    fireEvent.click(updated)
    await waitFor(() => expect(toasts().slice(shownBefore)).toEqual(['האימון עודכן']))

    const afterFirstTap = await db.routines.get('r1')

    expect(afterFirstTap?.history).toMatchObject({
      number: 3,
      open: false,
      others: [first, { number: 2, changedAt: minuteAgo, sections: minuteOld.sections }],
    })
    expect(document.querySelector('ion-alert')).toBeNull()

    fireEvent.click(updated)
    await waitFor(async () => expect((await db.routines.get('r1'))?.updatedAt).not.toBe(afterFirstTap?.updatedAt))

    expect((await db.routines.get('r1'))?.history).toEqual(afterFirstTap?.history)
  })

  it('saves a new routine under the given name and moves the workout to it', async () => {
    await openOverviewEditing()
    const presented = alertPresented()

    fireEvent.click(await screen.findByText('שמירה כאימון חדש'))
    await presented

    const name = screen.getByLabelText('שם האימון')

    expect(name).toHaveValue('אימון גוף מלא (עותק)')
    fireEvent.input(name, { target: { value: 'גוף מלא ב' } })
    fireEvent.click(screen.getByText('שמירה', { selector: '.alert-button-inner' }))

    await waitFor(async () => expect(await db.routines.count()).toBe(2))

    const created = (await db.routines.toArray()).find((saved) => saved.id !== 'r1')

    expect(created?.name).toBe('גוף מלא ב')
    expect(created?.sections[0].items.map((item) => item.exercises[0].name)).toEqual(['סקוואט', 'לחיצת חזה', 'חתירה'])
    expect(created?.sections[0].items[0].exercises[0].weight).toBe(50)
    expect((await db.routines.get('r1'))?.sections[0].items).toHaveLength(1)
    await waitFor(async () => expect((await savedWorkout('w1'))?.routineId).toBe(created?.id))
    await waitFor(() => expect(toasts()).toContain('נשמר אימון חדש'))
  })

  it('hides the update when the routine no longer exists', async () => {
    await db.routines.clear()
    await openOverviewEditing()

    expect(await screen.findByText('שמירה כאימון חדש')).toBeInTheDocument()
    expect(screen.queryByText('עדכון אימון גוף מלא')).not.toBeInTheDocument()
  })
})
