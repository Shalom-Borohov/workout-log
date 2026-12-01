import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { buttonByLabel, dialogName, ionElement, ionInput, modalPresented, OPEN_MODAL } from '../helpers/ionic'
import { openOverviewEditing } from '../helpers/live'
import { exercisePicker } from '../helpers/picker'
import { renderAt } from '../helpers/renderAt'
import { exercise, oct, open, reps, routine, workout } from '../helpers/workouts'

const session = workout({
  id: 'w1',
  startedAt: oct(26),
  finishedAt: null,
  exercises: [exercise('סקוואט', [open(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
})

const fullBody = routine('r1', 'אימון גוף מלא', [[{ name: 'סקוואט', target: reps(10) }]])

const legs = routine('r2', 'רגליים', [[{ name: 'לאנג׳', target: reps(12) }]])

function openSheet(name: string) {
  return waitFor(() => {
    const sheet = Array.from(document.querySelectorAll(OPEN_MODAL)).find((modal) => dialogName(modal) === name)

    if (!sheet) {
      throw new Error(`no open sheet named ${name}`)
    }

    return sheet
  })
}

freezeDate(oct(26, 12))

describe('VoiceOver names', () => {
  beforeEach(async () => {
    await resetDb()
    await saveWorkout(session)
    await saveRoutine(fullBody)
    await saveRoutine(legs)
  })

  it('names the exercises search field and its clear button in Hebrew, also after typing', async () => {
    renderAt('/tabs/exercises')
    const searchbar = await ionElement('ion-searchbar')

    expect(searchbar).toContainElement(await screen.findByLabelText('חיפוש'))
    expect(searchbar).toContainElement(await screen.findByLabelText('ניקוי החיפוש', { selector: 'button' }))

    ionInput(searchbar, 'סקו')
    await waitFor(() => expect(searchbar).toHaveClass('searchbar-has-value'))

    expect(searchbar).toContainElement(screen.getByLabelText('חיפוש'))
  })

  it('names the exercise picker search field and its clear button in Hebrew', async () => {
    await openOverviewEditing()
    fireEvent.click(await screen.findByText('הוספת תרגיל', { selector: 'ion-label' }))
    const picker = await exercisePicker()

    expect(await picker.findByLabelText('חיפוש')).toBeInTheDocument()
    expect(await picker.findByLabelText('ניקוי החיפוש', { selector: 'button' })).toBeInTheDocument()
  })

  it('names a half-height sheet grabber and says whether the sheet is expanded', async () => {
    renderAt('/tabs/timeline/workout/w1')
    const presented = modalPresented()
    fireEvent.click(await screen.findByLabelText('כל התרגילים'))
    await presented
    const sheet = await openSheet('תרגילים')
    const grabber = sheet.shadowRoot?.querySelector('[part="handle"]')

    expect(grabber).toHaveAttribute('aria-label', 'שינוי גודל')
    expect(grabber).toHaveAttribute('aria-expanded', 'false')

    if (!(grabber instanceof HTMLElement)) {
      throw new Error('no grabber')
    }

    fireEvent.click(grabber)

    await waitFor(() => expect(grabber).toHaveAttribute('aria-expanded', 'true'))
  })

  it('shows no grabber on a full-height sheet', async () => {
    renderAt('/tabs/timeline/workout/w1')
    fireEvent.click(await screen.findByText('סיום', { selector: 'ion-button' }))
    const sheet = await openSheet('סיכום האימון')

    expect(sheet.shadowRoot?.querySelector('[role="dialog"]')).not.toBeNull()
    expect(sheet.shadowRoot?.querySelector('[part="handle"]')).toBeNull()
  })

  it('names each routine start button after its routine', async () => {
    renderAt('/tabs/routines')

    expect(await buttonByLabel('התחל אימון גוף מלא')).toHaveTextContent('התחל')
    expect(await buttonByLabel('התחל רגליים')).toHaveTextContent('התחל')
  })
})
