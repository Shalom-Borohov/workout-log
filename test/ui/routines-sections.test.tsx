import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { saveRoutine } from '../../src/data/repo'
import type { Routine } from '../../src/domain/types'
import { resetDb } from '../helpers/db'
import { actionSheetPresented, ionElement, ionEvent, modalPresented, OPEN_MODAL } from '../helpers/ionic'
import { renderAt } from '../helpers/renderAt'
import { reps, routine } from '../helpers/workouts'

const base = routine('r1', 'אימון גוף מלא', [[{ name: 'סקוואט', target: reps(12) }]])

const threeParts: Routine = {
  ...base,
  sections: [
    { id: 's1', name: 'חימום', sets: 2, items: [] },
    { ...base.sections[0], id: 's2', name: 'עיקרי' },
    { id: 's3', name: 'מתיחות', sets: 1, items: [] },
  ],
}

const savedSectionNames = async () => (await db.routines.get('r1'))?.sections.map((section) => section.name)

const sheetOpen = () => document.querySelector(`${OPEN_MODAL} ion-reorder-group`) !== null

async function openArrange() {
  const shown = modalPresented()

  fireEvent.click(await screen.findByText('סידור החלקים', { selector: 'ion-label' }))
  await shown
}

function actionSheetButton(text: string) {
  const button = Array.from(document.querySelectorAll('ion-action-sheet .action-sheet-button')).find(
    (candidate) => candidate.textContent === text,
  )

  if (!button) {
    throw new Error(`no action sheet button ${text}`)
  }

  return button
}

const sheetButton = (text: string) => screen.getByText(text, { selector: 'ion-modal ion-button' })

async function tapSection(name: string) {
  const presented = actionSheetPresented()

  fireEvent.click(await screen.findByText(name, { selector: 'ion-modal ion-label' }))
  await presented

  return Array.from(document.querySelectorAll('.action-sheet-button'), (button) => button.textContent)
}

describe('arranging sections in the routine editor', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('offers "סידור החלקים" only with two sections or more', async () => {
    await saveRoutine(base)
    renderAt('/tabs/routines/r1')

    fireEvent.click(await screen.findByText('הוספת חלק'))

    expect(await screen.findByText('סידור החלקים', { selector: 'ion-label' })).toBeInTheDocument()
  })

  it('hides "סידור החלקים" with a single section', async () => {
    await saveRoutine(base)
    renderAt('/tabs/routines/r1')

    await screen.findByText('הוספת חלק')

    expect(screen.queryByText('סידור החלקים')).not.toBeInTheDocument()
  })

  it('shows a name of only spaces as a dim "שם החלק"', async () => {
    await saveRoutine({ ...threeParts, sections: [{ ...threeParts.sections[0], name: '  ' }, ...threeParts.sections.slice(1)] })
    renderAt('/tabs/routines/r1')
    await openArrange()

    expect(screen.getByText('שם החלק', { selector: 'ion-modal ion-label' })).toHaveAttribute('color', 'medium')
  })

  describe('with three sections', () => {
    it('names each row for VoiceOver, and a handle dropped where it started opens that row\'s menu once', async () => {
      expect(screen.getByRole('button', { name: 'עיקרי' })).toBeInTheDocument()
      const presented = actionSheetPresented()

      ionEvent(await ionElement('ion-reorder-group', OPEN_MODAL), 'ionReorderEnd', { from: 1, to: 1, complete: () => {} })
      fireEvent.click(await ionElement('ion-reorder', OPEN_MODAL))
      await presented

      expect(document.querySelectorAll('ion-action-sheet')).toHaveLength(1)
      expect(document.querySelector('ion-action-sheet .action-sheet-title')?.textContent).toBe('עיקרי')
    })

    beforeEach(async () => {
      await saveRoutine(threeParts)
      renderAt('/tabs/routines/r1')
      await openArrange()
    })

    it('saves a dragged order on "סיום"', async () => {
      ionEvent(await ionElement('ion-reorder-group', OPEN_MODAL), 'ionReorderEnd', { from: 0, to: 2, complete: () => {} })
      fireEvent.click(sheetButton('סיום'))

      await waitFor(async () => expect(await savedSectionNames()).toEqual(['עיקרי', 'מתיחות', 'חימום']))
    })

    it('"ביטול" drops the moves', async () => {
      ionEvent(await ionElement('ion-reorder-group', OPEN_MODAL), 'ionReorderEnd', { from: 0, to: 2, complete: () => {} })
      fireEvent.click(sheetButton('ביטול'))

      await waitFor(() => expect(sheetOpen()).toBe(false))
      expect(await savedSectionNames()).toEqual(['חימום', 'עיקרי', 'מתיחות'])
    })

    it('"הוספת חלק בהתחלה" adds a new first section', async () => {
      fireEvent.click(screen.getByText('הוספת חלק בהתחלה'))
      fireEvent.click(sheetButton('סיום'))

      await waitFor(async () => expect(await savedSectionNames()).toEqual(['חלק חדש', 'חימום', 'עיקרי', 'מתיחות']))
    })

    it('tapping a section moves it with an action sheet, with no move past either end', async () => {
      expect(await tapSection('חימום')).toEqual(['הזזה למטה', 'ביטול'])
      fireEvent.click(actionSheetButton('הזזה למטה'))
      await waitFor(() => expect(document.querySelector('ion-action-sheet')).toBeNull())

      expect(await tapSection('מתיחות')).toEqual(['הזזה למעלה', 'ביטול'])
      fireEvent.click(actionSheetButton('ביטול'))
      await waitFor(() => expect(document.querySelector('ion-action-sheet')).toBeNull())
      fireEvent.click(sheetButton('סיום'))

      await waitFor(async () => expect(await savedSectionNames()).toEqual(['עיקרי', 'חימום', 'מתיחות']))
    })
  })
})
