import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { setExerciseArea } from '../../src/data/exerciseAreas'
import { saveRoutine, saveWorkout } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { areaIconOf } from '../helpers/areas'
import { expectInOrder, ionElement, ionInput, OPEN_MODAL, radioByLabel } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'
import { done, exercise, oct, reps, routine, workout } from '../helpers/workouts'

const headerIconOf = (areaName: string) =>
  screen.getByText(areaName).closest('ion-list-header')?.querySelector('.body-area-icon')?.getAttribute('data-area')

const fullBody = routine('r1', 'אימון גוף מלא', [
  [{ name: 'סקוואט', target: reps(10) }],
  [{ name: 'לחיצת חזה', target: reps(8) }],
])

describe('exercises', () => {
  beforeEach(resetDb)
  freezeDate(oct(26, 12))

  it('exercise list filters', async () => {
    await saveRoutine(fullBody)
    await saveWorkout(workout({ id: 'w1', startedAt: oct(26, 8), exercises: [exercise('סקוואט', [done(20, 10), done(22, 8)])] }))
    renderAt('/tabs/exercises')

    expect(await screen.findByText('סקוואט')).toBeInTheDocument()
    expect(screen.getByText('לחיצת חזה')).toBeInTheDocument()
    expect(screen.getByText('22 ק״ג × 8').closest('ion-item')).toHaveTextContent('סקוואט')
    expect(screen.getByText('יום ב׳ 26.10').closest('ion-item')).toHaveTextContent('סקוואט')

    ionInput(await ionElement('ion-searchbar'), 'לחי')

    await waitFor(() => expect(screen.queryByText('סקוואט')).not.toBeInTheDocument())
    expect(screen.getByText('לחיצת חזה')).toBeInTheDocument()
  })

  it('exercise list groups exercises by body area with their icons, untagged last', async () => {
    await saveRoutine(routine('r1', 'אימון גוף מלא', [
      [{ name: 'סקוואט', target: reps(10) }],
      [{ name: 'לחיצת חזה', target: reps(8) }],
      [{ name: 'הכנסת סנטר', target: reps(10) }],
      [{ name: 'לאנג׳', target: reps(10) }],
    ]))
    await setExerciseArea('סקוואט', 'legs')
    await setExerciseArea('לאנג׳', 'legs')
    await setExerciseArea('לחיצת חזה', 'chest')
    renderAt('/tabs/exercises')

    await expectInOrder(['חזה', 'לחיצת חזה', 'רגליים', 'לאנג׳', 'סקוואט', 'ללא', 'הכנסת סנטר'])
    expect(headerIconOf('רגליים')).toBe('legs')
    expect(headerIconOf('ללא')).toBe('none')
    expect(areaIconOf(await screen.findByText('סקוואט'))).toBeUndefined()

    ionInput(await ionElement('ion-searchbar'), 'לחי')

    await waitFor(() => expect(screen.queryByText('רגליים')).not.toBeInTheDocument())
    expect(screen.queryByText('ללא')).not.toBeInTheDocument()
    expect(screen.getByText('חזה')).toBeInTheDocument()
  })

  it('exercise page sets the body area from a sheet', async () => {
    await saveRoutine(fullBody)
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    const label = await screen.findByText('אזור בגוף', { selector: 'ion-label' })
    const row = label.closest('ion-item')

    expect(row).toHaveTextContent('ללא')
    fireEvent.click(label)
    fireEvent.click(await radioByLabel('רגליים'))

    await waitFor(() => expect(row).toHaveTextContent('רגליים'))
    await waitFor(() => expect(document.querySelector(OPEN_MODAL)).toBeNull())
    expect(areaIconOf(label)).toBe('legs')
  })

  it('exercise page closes the area sheet when the current area is tapped again', async () => {
    await saveRoutine(fullBody)
    await setExerciseArea('סקוואט', 'legs')
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    fireEvent.click(await screen.findByText('אזור בגוף', { selector: 'ion-label' }))
    await waitFor(() => expect(document.querySelector(OPEN_MODAL)).not.toBeNull())
    fireEvent.click(await radioByLabel('רגליים'))

    await waitFor(() => expect(document.querySelector(OPEN_MODAL)).toBeNull())
  })

  it('exercise list leaves out the drills of a daily routine', async () => {
    await saveRoutine(fullBody)
    await saveRoutine({ ...routine('d1', 'חטיפי תנועה', [[{ name: 'גשר ישבן', target: reps(15) }]]), daily: true })
    renderAt('/tabs/exercises')

    expect(await screen.findByText('סקוואט')).toBeInTheDocument()
    expect(screen.queryByText('גשר ישבן')).not.toBeInTheDocument()
  })

  it('exercise list explains where exercises come from when there are none', async () => {
    renderAt('/tabs/exercises')

    expect(await screen.findByText('עוד אין תרגילים')).toBeInTheDocument()
    expect(screen.getByText('תרגילים יופיעו כאן אחרי שתוסיפו אימון בלשונית אימונים או תסיימו אימון.')).toBeInTheDocument()
  })

  it('exercise list says when a search matches nothing', async () => {
    await saveRoutine(fullBody)
    renderAt('/tabs/exercises')
    await screen.findByText('סקוואט')

    ionInput(await ionElement('ion-searchbar'), 'חתירה')

    expect(await screen.findByText('אין תוצאות עבור ״חתירה״')).toBeInTheDocument()
    expect(screen.queryByText('עוד אין תרגילים')).not.toBeInTheDocument()
  })

  it('keeps the typed search out of usage tracking when it matches nothing', async () => {
    await saveRoutine(fullBody)
    renderAt('/tabs/exercises')
    await screen.findByText('סקוואט')

    ionInput(await ionElement('ion-searchbar'), 'חתירה')

    expect((await screen.findByText('אין תוצאות עבור ״חתירה״')).closest('.ph-no-capture')).not.toBeNull()
  })

  it('leaves the fixed empty text open to usage tracking', async () => {
    renderAt('/tabs/exercises')

    expect((await screen.findByText('עוד אין תרגילים')).closest('.ph-no-capture')).toBeNull()
  })

  it('exercise history newest first', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(12), exercises: [exercise('סקוואט', [done(20, 10)])] }))
    await saveWorkout(workout({ id: 'w2', startedAt: oct(19), exercises: [exercise('סקוואט', [done(25, 8), done(25, 6)])] }))
    await saveWorkout(workout({ id: 'w3', startedAt: oct(26, 8), exercises: [exercise('סקוואט', [done(22, 10)])] }))
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    await expectInOrder(['יום ב׳ 26.10', 'יום ב׳ 19.10', 'יום ב׳ 12.10'])
    expect(screen.getByText('25 ק״ג × 8, 6')).toBeInTheDocument()
    expect(screen.getByText('20 ק״ג × 10')).toBeInTheDocument()
    expect(screen.getByLabelText('שיא חדש').closest('ion-item')).toHaveTextContent('יום ב׳ 19.10')
    expect(screen.getAllByLabelText('שיא חדש')).toHaveLength(1)
    expect(screen.queryByText('★')).not.toBeInTheDocument()
  })

  it('marks the best session of an exercise done without weight', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(12), exercises: [exercise('מתח', [done(null, 8)])] }))
    await saveWorkout(workout({ id: 'w2', startedAt: oct(19), exercises: [exercise('מתח', [done(null, 12)])] }))
    await saveWorkout(workout({ id: 'w3', startedAt: oct(26, 8), exercises: [exercise('מתח', [done(null, 10)])] }))
    renderAt(`/tabs/exercises/${encodeURIComponent('מתח')}`)

    await screen.findByText('יום ב׳ 19.10')
    expect(screen.getByLabelText('שיא חדש').closest('ion-item')).toHaveTextContent('יום ב׳ 19.10')
    expect(screen.getAllByLabelText('שיא חדש')).toHaveLength(1)
  })

  it('exercise history charts the heaviest weight once there are two weighted sessions', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(12), exercises: [exercise('סקוואט', [done(20, 10)])] }))
    await saveWorkout(workout({ id: 'w2', startedAt: oct(19), exercises: [exercise('סקוואט', [done(null, 12)])] }))
    await saveWorkout(workout({ id: 'w3', startedAt: oct(26, 8), exercises: [exercise('סקוואט', [done(20, 8), done(22.5, 6)])] }))
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    expect(await screen.findByRole('img', { name: 'משקל מרבי: מ־20 ק״ג ב־12.10 ל־22.5 ק״ג ב־26.10' })).toBeInTheDocument()
    expect(screen.getByText('22.5 ק״ג')).toBeInTheDocument()
    expect(screen.getByText('20 ק״ג · 12.10')).toBeInTheDocument()
  })

  it('leaves the first weight off the chart when it equals the last', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(12), exercises: [exercise('סקוואט', [done(20, 10)])] }))
    await saveWorkout(workout({ id: 'w2', startedAt: oct(19), exercises: [exercise('סקוואט', [done(20, 12)])] }))
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    const chart = await screen.findByRole('img', { name: /משקל מרבי/ })

    expect(within(chart).getByText('12.10')).toBeInTheDocument()
    expect(within(chart).queryByText(/· 12.10/)).not.toBeInTheDocument()
  })

  it('exercise history has no chart with fewer than two weighted sessions', async () => {
    await saveWorkout(workout({ id: 'w1', startedAt: oct(12), exercises: [exercise('סקוואט', [done(null, 12)])] }))
    await saveWorkout(workout({ id: 'w2', startedAt: oct(19), exercises: [exercise('סקוואט', [done(20, 10)])] }))
    renderAt(`/tabs/exercises/${encodeURIComponent('סקוואט')}`)

    await screen.findByText('יום ב׳ 19.10')
    expect(screen.queryByRole('img', { name: /משקל מרבי/ })).not.toBeInTheDocument()
  })

  it('tapping an exercise opens its history', async () => {
    await saveRoutine(fullBody)
    renderAt('/tabs/exercises')

    fireEvent.click(await screen.findByText('לחיצת חזה'))

    await waitFor(() => expect(currentPath()).toBe(`/tabs/exercises/${encodeURIComponent('לחיצת חזה')}`))
  })
})
