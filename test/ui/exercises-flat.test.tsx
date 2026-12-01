import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { setExerciseArea } from '../../src/data/exerciseAreas'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { hiddenFlat } from '../../src/data/hiddenFlat'
import { actionSheetPresented, buttonByLabel, expectInOrder, ionElement, ionInput, queryButtonByLabel } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'
import { done, exercise, oct, reps, routine, workout } from '../helpers/workouts'

const PRESS = 'לחיצת חזה'

const FLAT_DAYS = [26, 29, 33, 40, 47, 61]

async function saveFlat(names: string[]) {
  await saveRoutine(routine('r1', 'אימון גוף מלא', [...names, 'סקוואט'].map((name) => [{ name, target: reps(8) }])))
  for (const day of FLAT_DAYS) {
    await saveWorkout(
      workout({
        id: `w${day}`,
        startedAt: oct(day),
        exercises: [...names.map((name) => exercise(name, [done(60, 8)], reps(8))), exercise('סקוואט', [done(70 + day, 8)], reps(8))],
      }),
    )
  }
}

function tabButton(tab: string) {
  const button = document.querySelector(`ion-tab-button[tab="${tab}"]`)
  if (!button) {
    throw new Error(`no tab button ${tab}`)
  }

  return button
}

async function flatGroup() {
  const group = (await screen.findByText('בלי שינוי')).closest('section')
  if (!group) {
    throw new Error('the flat header is outside a section')
  }

  return group
}

describe('exercises with no change', () => {
  beforeEach(resetDb)
  freezeDate(oct(66, 12))

  it('lists a flat exercise above the area groups with its weeks, and opens its history', async () => {
    await saveFlat([PRESS])
    await setExerciseArea(PRESS, 'chest')
    renderAt('/tabs/exercises')

    await expectInOrder(['בלי שינוי', 'חזה'])
    const group = await flatGroup()
    const row = within(group).getByText(PRESS).closest('ion-item')

    expect(row).toHaveTextContent('5 שבועות')
    expect(within(group).queryByText('סקוואט')).not.toBeInTheDocument()

    fireEvent.click(within(group).getByText(PRESS))

    await waitFor(() => expect(currentPath()).toBe(`/tabs/exercises/${encodeURIComponent(PRESS)}`))
  })

  it('shows no group when nothing is flat', async () => {
    await saveFlat([])
    renderAt('/tabs/exercises')

    expect(await screen.findByText('סקוואט')).toBeInTheDocument()
    expect(screen.queryByText('בלי שינוי')).not.toBeInTheDocument()
  })

  it('hides the group while searching', async () => {
    await saveFlat([PRESS])
    renderAt('/tabs/exercises')
    await flatGroup()

    ionInput(await ionElement('ion-searchbar'), 'לחי')
    await waitFor(() => expect(screen.queryByText('בלי שינוי')).not.toBeInTheDocument())
    expect(screen.getByText(PRESS)).toBeInTheDocument()

    ionInput(await ionElement('ion-searchbar'), '')
    expect(await screen.findByText('בלי שינוי')).toBeInTheDocument()
  })

  it('swiping a row to הסתרה hides it, and the empty group goes with it', async () => {
    await saveFlat([PRESS])
    renderAt('/tabs/exercises')
    const group = await flatGroup()

    fireEvent.click(within(group).getByText('הסתרה', { selector: 'ion-item-option' }))

    await waitFor(() => expect(screen.queryByText('בלי שינוי')).not.toBeInTheDocument())
    expect(await hiddenFlat()).toEqual([{ name: PRESS, bestWorkoutId: 'w26' }])
  })

  it('swipes only the flat rows', async () => {
    await saveFlat([PRESS])
    renderAt('/tabs/exercises')
    await flatGroup()

    expect(screen.getByText('סקוואט').closest('ion-item-sliding')).toBeNull()
  })

  it('shows three rows, and the rest behind עוד', async () => {
    await saveFlat(['חתירה', 'לחיצת כתפיים', PRESS, 'פשיטת ירך'])
    renderAt('/tabs/exercises')
    const group = await flatGroup()

    expect(within(group).queryByText('פשיטת ירך')).not.toBeInTheDocument()

    fireEvent.click(within(group).getByText('עוד 1'))

    expect(await within(group).findByText('פשיטת ירך')).toBeInTheDocument()
    expect(within(group).queryByText('עוד 1')).not.toBeInTheDocument()
  })

  it('stays open coming back from an exercise, and folds after another tab', async () => {
    await saveFlat(['חתירה', 'לחיצת כתפיים', PRESS, 'פשיטת ירך'])
    renderAt('/tabs/exercises')
    const group = await flatGroup()
    fireEvent.click(within(group).getByText('עוד 1'))

    fireEvent.click(await within(group).findByText('פשיטת ירך'))
    await waitFor(() => expect(currentPath()).toBe(`/tabs/exercises/${encodeURIComponent('פשיטת ירך')}`))
    fireEvent.click(await ionElement('ion-back-button'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/exercises'))
    expect(within(group).getByText('פשיטת ירך')).toBeInTheDocument()

    fireEvent.click(tabButton('timeline'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/timeline'))
    fireEvent.click(tabButton('exercises'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/exercises'))

    expect(await within(await flatGroup()).findByText('עוד 1')).toBeInTheDocument()
    expect(within(await flatGroup()).queryByText('פשיטת ירך')).not.toBeInTheDocument()
  })
})

describe('the ⋯ of a flat exercise', () => {
  beforeEach(resetDb)
  freezeDate(oct(66, 12))

  const openMenu = async () => {
    const presented = actionSheetPresented()

    fireEvent.click(await buttonByLabel('פעולות לתרגיל'))
    await presented
  }

  it('hides it from בלי שינוי and shows it again', async () => {
    await saveFlat([PRESS])
    renderAt(`/tabs/exercises/${encodeURIComponent(PRESS)}`)

    await openMenu()
    expect(screen.getByRole('dialog', { name: PRESS })).toBe(document.querySelector('ion-action-sheet'))
    fireEvent.click(screen.getByText('הסתרה מ״בלי שינוי״'))
    await waitFor(async () => expect(await hiddenFlat()).toHaveLength(1))

    await openMenu()
    fireEvent.click(await screen.findByText('הצגה ב״בלי שינוי״'))
    await waitFor(async () => expect(await hiddenFlat()).toEqual([]))
  })

  it('is not there for an exercise that is not flat', async () => {
    await saveFlat([PRESS])
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    expect(await screen.findByText('אזור בגוף')).toBeInTheDocument()
    expect(queryButtonByLabel('פעולות לתרגיל')).toBeUndefined()
  })
})
