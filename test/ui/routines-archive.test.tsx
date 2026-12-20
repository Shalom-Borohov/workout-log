import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { ionElement } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'
import { done, exercise, oct, reps, routine, workout } from '../helpers/workouts'

const fullBody = { ...routine('r1', 'אימון גוף מלא', [[{ name: 'סקוואט', target: reps(12) }]]), createdAt: oct(1) }

const legs = { ...routine('r2', 'אימון רגליים', [[{ name: 'לאנג׳', target: reps(10) }]]), createdAt: oct(2) }

const visible = '.ion-page:not(.ion-page-hidden)'

const routineRow = (name: string) => screen.queryByText(name, { selector: `${visible} h2` })

describe('routines archive', () => {
  beforeEach(resetDb)
  freezeDate(oct(26, 12))

  it('archiving a routine from its swipe hides it, and its workouts stay on the timeline', async () => {
    await saveRoutine(fullBody)
    await saveRoutine(legs)
    await saveWorkout(workout({ id: 'w1', startedAt: oct(20), exercises: [exercise('סקוואט', [done(40, 12)])] }))
    renderAt('/tabs/routines')

    expect(await screen.findByText('אימון גוף מלא', { selector: 'h2' })).toBeInTheDocument()
    const [, fullBodyArchive] = await screen.findAllByText('ארכיון', { selector: 'ion-item-option' })
    fireEvent.click(fullBodyArchive)

    await waitFor(async () => expect((await db.routines.get('r1'))?.archived).toBe(true))
    await waitFor(() => expect(routineRow('אימון גוף מלא')).not.toBeInTheDocument())
    expect(routineRow('אימון רגליים')).toBeInTheDocument()
    expect(await screen.findByText('בארכיון')).toBeInTheDocument()
    expect(screen.getByText('1', { selector: 'ion-note' })).toBeInTheDocument()

    renderAt('/tabs/timeline')

    expect(await screen.findByText('אימון גוף מלא', { selector: `${visible} h2` })).toBeInTheDocument()
  })

  it('a full swipe archives the routine', async () => {
    await saveRoutine(fullBody)
    renderAt('/tabs/routines')

    fireEvent(await ionElement('ion-item-options'), new CustomEvent('ionSwipe', { detail: { side: 'end' }, bubbles: true }))

    await waitFor(async () => expect((await db.routines.get('r1'))?.archived).toBe(true))
  })

  it('the archive lists archived routines and opens one in the editor', async () => {
    await saveRoutine({ ...fullBody, archived: true })
    await saveRoutine(legs)
    renderAt('/tabs/routines')

    expect(await screen.findByText('אימון רגליים', { selector: 'h2' })).toBeInTheDocument()
    fireEvent.click(await screen.findByText('בארכיון'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/routines/archive'))
    fireEvent.click(await screen.findByText('אימון גוף מלא', { selector: `${visible} h2` }))

    await waitFor(() => expect(currentPath()).toBe('/tabs/routines/r1'))
  })

  it('the archive shows only archived gym routines, with when each was last done', async () => {
    await saveRoutine({ ...fullBody, archived: true })
    await saveRoutine(legs)
    await saveWorkout(workout({ id: 'w1', startedAt: oct(23), exercises: [exercise('סקוואט', [done(40, 12)])] }))
    renderAt('/tabs/routines/archive')

    expect(await screen.findByText('אימון גוף מלא', { selector: 'h2' })).toBeInTheDocument()
    expect(await screen.findByText('נעשה לפני 3 ימים · תרגיל אחד')).toBeInTheDocument()
    expect(routineRow('אימון רגליים')).not.toBeInTheDocument()
    expect(screen.queryByText('התחל')).not.toBeInTheDocument()
  })

  it('"החזרה" brings the last archived routine back and returns to אימונים', async () => {
    await saveRoutine({ ...fullBody, archived: true })
    renderAt('/tabs/routines/archive')

    fireEvent.click(await screen.findByText('החזרה', { selector: 'ion-item-option' }))

    await waitFor(async () => expect((await db.routines.get('r1'))?.archived).toBe(false))
    await waitFor(() => expect(currentPath()).toBe('/tabs/routines'))
  })

  it('with every routine archived, אימונים shows only the "בארכיון" row', async () => {
    await saveRoutine({ ...fullBody, archived: true })
    renderAt('/tabs/routines')

    expect(await screen.findByText('בארכיון')).toBeInTheDocument()
    expect(screen.queryByText('אין עדיין אימונים')).not.toBeInTheDocument()
    expect(routineRow('אימון גוף מלא')).not.toBeInTheDocument()
  })

  it('a gym routine moves to the archive and back from its editor', async () => {
    await saveRoutine(fullBody)
    renderAt('/tabs/routines/r1')

    fireEvent.click(await screen.findByText('העברה לארכיון'))
    await waitFor(async () => expect((await db.routines.get('r1'))?.archived).toBe(true))

    fireEvent.click(await screen.findByText('הוצאה מהארכיון'))
    await waitFor(async () => expect((await db.routines.get('r1'))?.archived).toBe(false))
    expect(await screen.findByText('העברה לארכיון')).toBeInTheDocument()
    expect(currentPath()).toBe('/tabs/routines/r1')
  })

  it('back from restoring the last archived routine in its editor lands on אימונים', async () => {
    await saveRoutine({ ...fullBody, archived: true })
    renderAt('/tabs/routines/archive')

    fireEvent.click(await screen.findByText('אימון גוף מלא', { selector: 'h2' }))
    await waitFor(() => expect(currentPath()).toBe('/tabs/routines/r1'))
    fireEvent.click(await screen.findByText('הוצאה מהארכיון'))
    await waitFor(async () => expect((await db.routines.get('r1'))?.archived).toBe(false))
    fireEvent.click(await ionElement('ion-back-button'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/routines'))
  })
})
