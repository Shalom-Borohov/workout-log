import { beforeEach, describe, expect, it } from 'vitest'
import { hiddenFlat, hideFlat, showFlat } from '../../src/data/hiddenFlat'
import { resetDb } from '../helpers/db'

describe('hidden flat exercises', () => {
  beforeEach(resetDb)

  it('hides nothing until an exercise is hidden', async () => {
    expect(await hiddenFlat()).toEqual([])
  })

  it('keeps one hide per exercise, for its latest best', async () => {
    await hideFlat('לחיצת חזה', 'w26')
    await hideFlat('סקוואט', 'w29')
    await hideFlat('לחיצת חזה', 'w40')

    expect(await hiddenFlat()).toEqual([
      { name: 'סקוואט', bestWorkoutId: 'w29' },
      { name: 'לחיצת חזה', bestWorkoutId: 'w40' },
    ])
  })

  it('shows an exercise again', async () => {
    await hideFlat('לחיצת חזה', 'w26')
    await hideFlat('סקוואט', 'w29')
    await showFlat('לחיצת חזה')

    expect(await hiddenFlat()).toEqual([{ name: 'סקוואט', bestWorkoutId: 'w29' }])
  })

  it('keeps both of two hides made at once', async () => {
    await Promise.all([hideFlat('לחיצת חזה', 'w26'), hideFlat('סקוואט', 'w29')])

    expect(await hiddenFlat()).toHaveLength(2)
  })
})
