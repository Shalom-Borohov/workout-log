import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { firstSectionNames, firstSectionRoutineNames, resetDb } from '../helpers/db'
import { modalPresented } from '../helpers/ionic'
import { openOverviewEditing } from '../helpers/live'
import { addPicked } from '../helpers/picker'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, oct, open, reps, routine, seconds, workout } from '../helpers/workouts'

const base = routine('r1', 'אימון גוף מלא', [
  [{ name: 'סקוואט', target: reps(12) }],
  [
    { name: 'לחיצת חזה', target: reps(10) },
    { name: 'פלאנק', target: seconds(30) },
  ],
])

const fullBody = {
  ...base,
  sections: [
    {
      ...base.sections[0],
      items: base.sections[0].items.map((item, itemIndex) => ({ ...item, sets: itemIndex === 0 ? 5 : 4 })),
    },
  ],
}

const history = workout({
  id: 'prev',
  startedAt: oct(22),
  exercises: [exercise('דדליפט', [done(80, 8)]), exercise('חתירה', [done(30, 12)])],
})

const session = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [done(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
})

freezeDate(oct(26, 12))

describe('"הוספת תרגיל לפני"', () => {
  beforeEach(async () => {
    await resetDb()
    await saveWorkout(history)
  })

  it('in the routine editor puts the ticked ones before the exercise, in tick order, with its sets', async () => {
    await saveRoutine(fullBody)
    renderAt('/tabs/routines/r1')
    const sheetShown = modalPresented()

    fireEvent.click(await screen.findByText('סקוואט', { selector: 'h2' }))
    await sheetShown
    fireEvent.click(screen.getByText('הוספת תרגיל לפני'))
    await addPicked('חתירה', 'דדליפט')

    await waitFor(async () =>
      expect(await firstSectionRoutineNames('r1')).toEqual(['חתירה', 'דדליפט', 'סקוואט', 'לחיצת חזה + פלאנק']),
    )
    expect((await db.routines.get('r1'))?.sections[0].items.map((item) => item.sets)).toEqual([5, 5, 5, 4])
  })

  it('in a workout puts them before the exercise and the card stays on the current one', async () => {
    await saveWorkout(session)
    await openOverviewEditing()
    const sheetShown = modalPresented()

    fireEvent.click(await screen.findByText('סקוואט', { selector: 'ion-modal ion-item ion-label' }))
    await sheetShown
    fireEvent.click(screen.getByText('הוספת תרגיל לפני'))
    await addPicked('חתירה')

    await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['חתירה', 'סקוואט', 'לחיצת חזה']))
    expect(screen.getByText('סקוואט', { selector: 'h1' })).toBeInTheDocument()
    expect(screen.getByText('עיקרי · 2 מתוך 3')).toBeInTheDocument()
  })
})
