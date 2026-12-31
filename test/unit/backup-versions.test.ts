import { beforeEach, expect, it } from 'vitest'
import { exportBackup, parseBackup } from '../../src/data/backup'
import { saveRoutine } from '../../src/data/repo'
import type { Routine } from '../../src/domain/types'
import { resetDb } from '../helpers/db'
import { oct, reps, routine } from '../helpers/workouts'

const legs = routine('r1', 'רגליים', [[{ name: 'סקוואט', target: reps(10), weight: 60 }]])

const before = routine('r1', 'רגליים', [[{ name: 'מתח', target: reps(8) }]]).sections

const versioned: Routine = {
  ...legs,
  history: { number: 2, changedAt: oct(20), open: false, others: [{ number: 1, changedAt: oct(1), sections: before }] },
}

const exported = async () => JSON.parse(JSON.stringify(await exportBackup(oct(26))))

beforeEach(resetDb)

it('keeps the versions of a routine through a backup', async () => {
  await saveRoutine(versioned)

  expect(parseBackup(await exported()).routines).toEqual([versioned])
})

it('fills in the weight, the tip and the set count a kept version lacks', async () => {
  const [section] = before
  const bareSections = [{ ...section, items: [{ id: 'i1', exercises: [{ name: 'מתח', target: reps(8) }] }] }]
  const bare = { ...legs, history: { ...versioned.history, others: [{ number: 1, changedAt: oct(1), sections: bareSections }] } }

  const [parsed] = parseBackup({ ...(await exported()), routines: [bare] }).routines

  expect(parsed.history?.others[0].sections[0].items).toEqual([
    { id: 'i1', sets: null, exercises: [{ name: 'מתח', target: reps(8), weight: null, tip: '' }] },
  ])
})

it('imports a routine from before versions as it is', async () => {
  const [parsed] = parseBackup({ ...(await exported()), routines: [legs] }).routines

  expect(parsed).toStrictEqual(legs)
})

it('rejects a malformed history', async () => {
  const valid = await exported()
  const { history } = versioned

  const malformed = [
    'גרסה 1',
    { ...history, number: '2' },
    { ...history, open: 'כן' },
    { ...history, others: undefined },
    { ...history, others: [{ number: 1, changedAt: oct(1) }] },
    { ...history, others: [{ number: 1, sections: before }] },
  ]

  for (const badHistory of malformed) {
    expect(() => parseBackup({ ...valid, routines: [{ ...legs, history: badHistory }] })).toThrow('קובץ הגיבוי לא תקין')
  }
})
