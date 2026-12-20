import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { activeWorkout, saveRoutine } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { buttonByLabel } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'
import { oct, reps, routine } from '../helpers/workouts'

const squatOnly = [[{ name: 'סקוואט', target: reps(10) }]]

const oldPhase = { ...routine('r1', 'אימון ישן', squatOnly), createdAt: oct(1), archived: true }

const current = { ...routine('r2', 'אימון חדש', squatOnly), createdAt: oct(2) }

const optionNames = () => Array.from(document.querySelectorAll('ion-modal ion-select-option'), (option) => option.textContent)

describe('archived routines in the timeline pickers', () => {
  beforeEach(resetDb)
  freezeDate(oct(26, 12))

  it('"התחל אימון" leaves archived routines out', async () => {
    await saveRoutine(oldPhase)
    await saveRoutine(current)
    renderAt('/tabs/timeline')

    fireEvent.click(await screen.findByText('התחל אימון'))

    await waitFor(async () => expect((await activeWorkout())?.routineId).toBe('r2'))
  })

  it('"התחל אימון" opens אימונים when every gym routine is archived', async () => {
    await saveRoutine(oldPhase)
    renderAt('/tabs/timeline')

    fireEvent.click(await screen.findByText('התחל אימון'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/routines'))
  })

  it('"אימון קודם" lists archived routines after the active ones and picks an active one', async () => {
    await saveRoutine({ ...oldPhase, createdAt: oct(3) })
    await saveRoutine(current)
    renderAt('/tabs/timeline')

    fireEvent.click(await buttonByLabel('הוספה'))
    fireEvent.click(await screen.findByText('אימון קודם', { selector: '.action-sheet-button *' }))

    await waitFor(() => expect(optionNames()).toEqual(['אימון חדש', 'אימון ישן']))
    expect(document.querySelector('ion-modal ion-select')).toHaveProperty('value', 'r2')
  })
})
