import { expect, it } from 'vitest'
import { versionDifference } from '../../src/domain/versionDifference'
import { reps, routine, seconds } from '../helpers/workouts'

type Exercises = Parameters<typeof routine>[2]

const sections = (exercises: Exercises, sets = 3) => routine('r1', 'רגליים', exercises, sets).sections

const squat = { name: 'סקוואט', target: reps(10), weight: 60 }

const pullUp = { name: 'מתח', target: reps(8) }

const plank = { name: 'פלאנק', target: seconds(60) }

it('lists the exercises only in this version and only in the current one', () => {
  expect(versionDifference(sections([[squat], [pullUp]]), sections([[squat], [plank]]))).toEqual({
    added: ['מתח'],
    missing: ['פלאנק'],
    changed: [],
  })
})

it('gives this version’s own numbers for a changed exercise', () => {
  const current = sections([[{ ...squat, target: reps(12), weight: 70 }], [pullUp]])

  expect(versionDifference(sections([[squat], [pullUp]]), current).changed).toEqual([
    { name: 'סקוואט', plans: [{ sets: 3, target: reps(10), weight: 60 }], tipOnly: false },
  ])
})

it('counts a different number of sets, also when it comes from the section', () => {
  expect(versionDifference(sections([[squat]], 4), sections([[squat]], 3)).changed).toEqual([
    { name: 'סקוואט', plans: [{ sets: 4, target: reps(10), weight: 60 }], tipOnly: false },
  ])
})

it('says when only the tip differs', () => {
  const difference = versionDifference(sections([[squat]]), sections([[{ ...squat, tip: 'גב ישר' }]]))

  expect(difference.changed).toMatchObject([{ name: 'סקוואט', tipOnly: true }])
})

it('compares every occurrence of a repeated exercise and names it once', () => {
  const light = { ...squat, weight: 40 }

  expect(versionDifference(sections([[squat], [light]]), sections([[squat]]))).toEqual({
    added: [],
    missing: [],
    changed: [
      {
        name: 'סקוואט',
        plans: [
          { sets: 3, target: reps(10), weight: 60 },
          { sets: 3, target: reps(10), weight: 40 },
        ],
        tipOnly: false,
      },
    ],
  })
  expect(versionDifference(sections([[pullUp], [pullUp]]), sections([[squat]])).added).toEqual(['מתח'])
})

it('is empty when only the order or the pairs differ', () => {
  expect(versionDifference(sections([[squat], [pullUp]]), sections([[pullUp, squat]]))).toEqual({
    added: [],
    missing: [],
    changed: [],
  })
})

it('is empty when the two copies of a repeated exercise only swapped places', () => {
  const heavy = { ...squat, tip: 'גב ישר' }
  const light = { ...squat, weight: 40 }

  expect(versionDifference(sections([[heavy], [light]]), sections([[light], [heavy]])).changed).toEqual([])
})

it('says only the tip differs when two copies of an exercise swapped their tips', () => {
  const light = { ...squat, weight: 40 }

  const difference = versionDifference(
    sections([[{ ...squat, tip: 'גב ישר' }], [light]]),
    sections([[squat], [{ ...light, tip: 'גב ישר' }]]),
  )

  expect(difference.changed).toMatchObject([{ name: 'סקוואט', tipOnly: true }])
})

it('reads a weight of 0 as no weight', () => {
  expect(versionDifference(sections([[{ ...pullUp, weight: 0 }]]), sections([[pullUp]])).changed).toEqual([])
})
