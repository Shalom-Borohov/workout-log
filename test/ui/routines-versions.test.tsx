import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { saveRoutine } from '../../src/data/repo'
import type { Routine } from '../../src/domain/types'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { ionChange, ionElement, ionField, OPEN_MODAL, toasts } from '../helpers/ionic'
import { renderAt } from '../helpers/renderAt'
import { dailyRoutine, oct, reps, routine } from '../helpers/workouts'

const squat = { name: 'סקוואט', target: reps(10), weight: 60 }

const pullUp = { name: 'מתח', target: reps(8) }

const legs: Routine = { ...routine('r1', 'רגליים', [[squat]]), createdAt: oct(1) }

const drill: Routine = { ...dailyRoutine('r1', 'רגליים', [[squat]]), createdAt: oct(1) }

const withVersions = (single: Routine, firstChangedAt = oct(1)): Routine => ({
  ...single,
  history: {
    number: 2,
    changedAt: oct(20),
    open: false,
    others: [
      { number: 1, changedAt: firstChangedAt, sections: routine('r1', 'רגליים', [[{ ...squat, weight: 50 }], [pullUp]]).sections },
    ],
  },
})

const PAGES = [
  { kind: 'gym', single: legs, path: '/tabs/routines/r1' },
  { kind: 'daily', single: drill, path: '/tabs/daily/r1' },
]

const versionsRow = () => screen.findByText('גרסאות', { selector: 'ion-item ion-label' })

const queryVersionsRow = () => screen.queryByText('גרסאות', { selector: 'ion-item ion-label' })

const exerciseRow = (name: string) => screen.findByText(name, { selector: 'h2' })

async function openSheet() {
  fireEvent.click(await versionsRow())

  const modal = (await ionElement('ion-content', OPEN_MODAL)).closest('ion-modal')

  if (!(modal instanceof HTMLElement)) {
    throw new Error('versions sheet not found')
  }

  return modal
}

function versionRow(modal: HTMLElement, name: string) {
  const row = within(modal).getByText(name).closest('ion-item')

  if (!row) {
    throw new Error(`no row for ${name}`)
  }

  return row
}

const sheetClosed = () => waitFor(() => expect(document.querySelector(OPEN_MODAL)).toBeNull())

async function setWeight(weight: string) {
  ionChange(await ionField('משקל התחלתי (ק״ג)'), weight)
  await waitFor(async () =>
    expect((await db.routines.get('r1'))?.sections[0].items[0].exercises[0].weight).toBe(Number(weight)),
  )
}

freezeDate(oct(26, 12))

describe.each(PAGES)('versions of a $kind routine', ({ single, path }) => {
  beforeEach(resetDb)

  it('shows nothing about versions while there is only one', async () => {
    await saveRoutine(single)
    renderAt(path)

    await exerciseRow('סקוואט')

    expect(queryVersionsRow()).not.toBeInTheDocument()
  })

  it('brings up the row after an edit, and takes it away when the edit is undone by hand', async () => {
    await saveRoutine(single)
    renderAt(path)
    fireEvent.click(await exerciseRow('סקוואט'))

    await setWeight('70')

    expect(await versionsRow()).toBeInTheDocument()
    expect(screen.getByText('גרסה 2', { selector: 'ion-item ion-note' })).toBeInTheDocument()

    await setWeight('60')

    await waitFor(() => expect(queryVersionsRow()).not.toBeInTheDocument())
  })

  it('lists the versions, newest first, with the date, the count and the difference', async () => {
    await saveRoutine(withVersions(single))
    renderAt(path)

    const modal = await openSheet()

    expect(Array.from(modal.querySelectorAll('h2'), (title) => title.textContent)).toEqual(['גרסה 2', 'גרסה 1'])
    expect(within(modal).getByText('ההבדל מהגרסה הנוכחית')).toBeInTheDocument()

    const current = versionRow(modal, 'גרסה 2')
    const first = versionRow(modal, 'גרסה 1')

    expect(within(current).getByText('עודכן 20.10 · תרגיל אחד')).toBeInTheDocument()
    expect(within(current).getByText('הגרסה הנוכחית')).toBeInTheDocument()
    expect(current.querySelectorAll('p')).toHaveLength(1)
    expect(within(first).getByText('נוצר 1.10 · 2 תרגילים')).toBeInTheDocument()
    expect(within(first).getByText('עם \u2068מתח\u2069')).toBeInTheDocument()
    expect(within(first).getByText('\u2068סקוואט\u2069: 3 סטים · 10 חזרות · 50 ק״ג')).toBeInTheDocument()
    expect(within(first).queryByText('הגרסה הנוכחית')).not.toBeInTheDocument()
  })

  it('says version 1 was created, also after the first round of editing moved its date', async () => {
    await saveRoutine(withVersions(single, oct(1, 10, 5)))
    renderAt(path)

    expect(within(versionRow(await openSheet(), 'גרסה 1')).getByText('נוצר 1.10 · 2 תרגילים')).toBeInTheDocument()
  })

  it('switches on tap, closes the sheet and says which version it is on', async () => {
    await saveRoutine(withVersions(single))
    renderAt(path)

    fireEvent.click(versionRow(await openSheet(), 'גרסה 1'))

    await sheetClosed()
    expect(await exerciseRow('מתח')).toBeInTheDocument()
    expect(screen.getByText('גרסה 1', { selector: 'ion-item ion-note' })).toBeInTheDocument()
    expect(toasts()).toContain('האימון עבר לגרסה 1')
  })

  it('names the version it is on after switching there and straight back', async () => {
    await saveRoutine(withVersions(single))
    renderAt(path)

    fireEvent.click(versionRow(await openSheet(), 'גרסה 1'))
    await sheetClosed()
    await waitFor(() => expect(toasts()).toContain('האימון עבר לגרסה 1'))
    fireEvent.click(versionRow(await openSheet(), 'גרסה 2'))

    await waitFor(() => expect(toasts()).toContain('האימון עבר לגרסה 2'))
    expect(toasts()).not.toContain('האימון עבר לגרסה 1')
  })

  it('only closes the sheet when the current version is tapped', async () => {
    const stored = withVersions(single)

    await saveRoutine(stored)
    renderAt(path)
    const shownBefore = toasts().length

    fireEvent.click(versionRow(await openSheet(), 'גרסה 2'))

    await sheetClosed()
    expect(await db.routines.get('r1')).toEqual(stored)
    expect(toasts()).toHaveLength(shownBefore)
  })
})

describe('the note in the versions sheet', () => {
  beforeEach(resetDb)

  const WEIGHTS_NOTE = 'בתרגיל שכבר עשיתם, המשקל והחזרות באימון ממשיכים מהפעם הקודמת.'

  it('explains when a version is kept, and for a gym routine where the weights come from', async () => {
    await saveRoutine(withVersions(legs))
    renderAt('/tabs/routines/r1')

    const sheet = within(await openSheet())

    expect(sheet.getByText('כשמשנים את האימון, הגרסה הקודמת נשמרת כאן. שינויים ברצף נחשבים לגרסה אחת.')).toBeInTheDocument()
    expect(sheet.getByText(WEIGHTS_NOTE)).toBeInTheDocument()
  })

  it('says nothing about weights for a daily routine', async () => {
    await saveRoutine(withVersions(drill))
    renderAt('/tabs/daily/r1')

    expect(within(await openSheet()).queryByText(WEIGHTS_NOTE)).not.toBeInTheDocument()
  })
})
