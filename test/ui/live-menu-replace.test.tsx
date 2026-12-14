import { fireEvent, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { saveWorkout } from '../../src/data/repo'
import { firstSectionNames, resetDb, savedWorkout } from '../helpers/db'
import { ionElement, ionInput, OPEN_MODAL } from '../helpers/ionic'
import { chooseFromMenu, heading, openMenu } from '../helpers/live'
import { exercisePicker, pickerSearch } from '../helpers/picker'
import { renderAt } from '../helpers/renderAt'
import { done, exercise, itemWorkout, oct, open, reps, workout } from '../helpers/workouts'

const openSheet = () => document.querySelector(OPEN_MODAL)

async function pickFromMenu(name: string, menuRow = 'החלפת תרגיל') {
  await chooseFromMenu(menuRow)
  fireEvent.click(await (await exercisePicker()).findByText(name))
  await waitFor(() => expect(openSheet()).toBeNull())
}

beforeEach(async () => {
  await resetDb()
  await saveWorkout(workout({ id: 'prev', startedAt: oct(22), exercises: [exercise('דדליפט', [done(80, 8), done(80, 6)], reps(8))] }))
})

describe('replacing from the exercise menu', () => {
  beforeEach(async () => {
    await saveWorkout(
      workout({
        id: 'w1',
        startedAt: oct(26),
        finishedAt: null,
        exercises: [exercise('סקוואט', [open(60, 10), open(60, 10)]), exercise('לחיצת חזה', [open(40, 10)])],
      }),
    )
    renderAt('/tabs/timeline/workout/w1')
    await heading('סקוואט')
  })

  it('puts the picked exercise on the card without opening its sheet', async () => {
    await pickFromMenu('דדליפט')

    expect(await heading('דדליפט')).toBeInTheDocument()
    await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['דדליפט', 'לחיצת חזה']))
  })

  it('leaves the card as it was on "ביטול", without opening the sheet', async () => {
    await chooseFromMenu('החלפת תרגיל')
    fireEvent.click(await (await exercisePicker()).findByText('ביטול'))

    await waitFor(() => expect(openSheet()).toBeNull())
    expect(await heading('סקוואט')).toBeInTheDocument()
    expect(await firstSectionNames('w1')).toEqual(['סקוואט', 'לחיצת חזה'])
  })

  it('replaces with a typed name that was never logged', async () => {
    await chooseFromMenu('החלפת תרגיל')
    ionInput(await pickerSearch(), 'פולאובר')
    fireEvent.click(await (await exercisePicker()).findByText('תרגיל חדש: פולאובר'))

    expect(await heading('פולאובר')).toBeInTheDocument()
    await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['פולאובר', 'לחיצת חזה']))
  })
})

describe('undoing a replace', () => {
  beforeEach(async () => {
    await saveWorkout(
      workout({
        id: 'w1',
        startedAt: oct(26),
        finishedAt: null,
        exercises: [exercise('סקוואט', [done(60, 10), open(65, 8)]), exercise('לחיצת חזה', [open(40, 10)])],
      }),
    )
    renderAt('/tabs/timeline/workout/w1')
    await heading('סקוואט')
  })

  it('splits off the ticked set, then puts the exercise back as it was', async () => {
    await pickFromMenu('דדליפט')
    await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['סקוואט', 'דדליפט', 'לחיצת חזה']))

    await chooseFromMenu('ביטול החלפה')

    await waitFor(async () => expect(await firstSectionNames('w1')).toEqual(['סקוואט', 'לחיצת חזה']))
    expect((await savedWorkout('w1'))?.sections[0].items[0].exercises[0].sets).toEqual([done(60, 10), open(65, 8)])
    expect(await heading('סקוואט')).toBeInTheDocument()
  })

  it('is no longer offered once the new exercise changes', async () => {
    const user = userEvent.setup()

    await pickFromMenu('דדליפט')
    expect((await openMenu())[0]).toBe('ביטול החלפה')
    fireEvent.click(await ionElement('.action-sheet-cancel'))
    await waitFor(() => expect(document.querySelector('ion-action-sheet')).toBeNull())

    await user.click(await screen.findByRole('button', { name: 'דדליפט סט 1', pressed: false }))

    expect((await openMenu())[0]).toBe('החלפת תרגיל')
  })

  it('is no longer offered once the ticked part that was split off changes', async () => {
    const user = userEvent.setup()

    await pickFromMenu('דדליפט')
    fireEvent.click(screen.getByText('הקודם', { selector: 'ion-button' }))
    await heading('סקוואט')
    await user.click(await screen.findByRole('button', { name: 'סקוואט סט 1', pressed: true }))
    fireEvent.click(screen.getByText('הבא', { selector: 'ion-button' }))
    await heading('דדליפט')

    expect((await openMenu())[0]).toBe('החלפת תרגיל')
  })
})

describe('replacing in a pair', () => {
  beforeEach(async () => {
    await saveWorkout(itemWorkout([exercise('דדליפט', [done(80, 8), open(80, 8)]), exercise('מתח', [done(null, 8), open(null, 8)])]))
    renderAt('/tabs/timeline/workout/w1')
  })

  it('offers the undo on the exercise that was replaced, when its partner has the same name', async () => {
    await pickFromMenu('דדליפט', 'החלפת מתח')

    expect((await openMenu()).slice(0, 2)).toEqual(['החלפת דדליפט', 'ביטול החלפה'])
  })

  it('offers no new exercise for a name already in the list', async () => {
    await chooseFromMenu('החלפת מתח')
    ionInput(await pickerSearch(), 'דדליפט')
    const picker = await exercisePicker()

    expect(await picker.findByText('דדליפט')).toBeInTheDocument()
    expect(picker.queryByText('תרגיל חדש: דדליפט')).toBeNull()
  })
})
