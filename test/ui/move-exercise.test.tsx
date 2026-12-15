import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { firstSectionNames, firstSectionRoutineNames, resetDb } from '../helpers/db'
import { actionSheetPresented, ionElement, ionEvent, OPEN_MODAL } from '../helpers/ionic'
import { openOverviewEditing, pause } from '../helpers/live'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, reps, routine, workout } from '../helpers/workouts'

const legs = routine('r1', 'אימון רגליים', [
  [{ name: 'סקוואט', target: reps(10) }],
  [{ name: 'לאנג׳', target: reps(10) }],
  [{ name: 'דדליפט', target: reps(8) }],
])

const savedRoutineNames = () => firstSectionRoutineNames('r1')

const SETTLE_MS = 50

const sheetButtons = () => Array.from(document.querySelectorAll('ion-action-sheet .action-sheet-button'), (button) => button.textContent)

const sheetHeader = () => document.querySelector('ion-action-sheet .action-sheet-title')?.textContent

function sheetButton(text: string) {
  const button = Array.from(document.querySelectorAll('ion-action-sheet .action-sheet-button')).find((candidate) => candidate.textContent === text)

  if (!button) {
    throw new Error(`no action sheet button ${text}`)
  }

  return button
}

async function endReorder(from: number, to: number, scope = 'ion-content') {
  ionEvent(await ionElement('ion-reorder-group', scope), 'ionReorderEnd', { from, to, complete: () => {} })
}

describe('moving an exercise by tapping its handle in the routine editor', () => {
  beforeEach(async () => {
    await resetDb()
    await saveRoutine(legs)
    renderAt('/tabs/routines/r1')
    await screen.findByRole('button', { name: 'לאנג׳' })
  })

  it('a handle dropped where it started opens a sheet named after the exercise, and moves it down', async () => {
    const presented = actionSheetPresented()

    await endReorder(1, 1)
    await presented

    expect(sheetHeader()).toBe('לאנג׳')
    expect(sheetButtons()).toEqual(['הזזה למעלה', 'הזזה למטה', 'ביטול'])

    fireEvent.click(sheetButton('הזזה למטה'))

    await waitFor(async () => expect(await savedRoutineNames()).toEqual(['סקוואט', 'דדליפט', 'לאנג׳']))
  })

  it('a click on the named handle opens the sheet, without "הזזה למעלה" on the first row', async () => {
    const presented = actionSheetPresented()

    fireEvent.click(screen.getByRole('button', { name: 'הזזת סקוואט' }))
    await presented

    expect(sheetButtons()).toEqual(['הזזה למטה', 'ביטול'])
    expect(screen.queryByText('שם התרגיל')).toBeNull()
  })

  it('a real drag moves without a sheet, and the click that follows it opens none', async () => {
    await endReorder(0, 2)
    fireEvent.click(screen.getByRole('button', { name: 'הזזת לאנג׳' }))

    await waitFor(async () => expect(await savedRoutineNames()).toEqual(['לאנג׳', 'דדליפט', 'סקוואט']))
    expect(document.querySelector('ion-action-sheet')).toBeNull()
  })
})

describe('moving an exercise by tapping its handle while editing a workout', () => {
  beforeEach(resetDb)

  it('moves the exercise up from the sheet', async () => {
    await saveWorkout(
      workout({
        id: 'w1',
        startedAt: oct(26),
        finishedAt: null,
        exercises: [exercise('סקוואט', [open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
      }),
    )
    await openOverviewEditing()
    const presented = actionSheetPresented()

    await endReorder(1, 1, OPEN_MODAL)
    await presented
    expect(sheetButtons()).toEqual(['הזזה למעלה', 'ביטול'])
    fireEvent.click(sheetButton('הזזה למעלה'))

    await waitFor(async () =>
      expect(await firstSectionNames('w1')).toEqual(['לחיצת חזה', 'סקוואט']),
    )
  })

  it('opens nothing in a section with one exercise', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(26), finishedAt: null, exercises: [exercise('סקוואט', [open(60, 10)])] }))
    await openOverviewEditing()

    await endReorder(0, 0, OPEN_MODAL)
    fireEvent.click(screen.getByRole('button', { name: 'הזזת סקוואט' }))

    await pause(SETTLE_MS)
    expect(document.querySelector('ion-action-sheet')).toBeNull()
  })
})
