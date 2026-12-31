import { expect, it } from 'vitest'
import { differenceLines as isolatedLines } from '../../src/pages/routines/differenceLines'
import { reps, routine, seconds } from '../helpers/workouts'

const differenceLines = (...versions: Parameters<typeof isolatedLines>) =>
  isolatedLines(...versions).map((line) => line.replace(/[\u2068\u2069]/g, ''))

type Exercises = Parameters<typeof routine>[2]

const sections = (exercises: Exercises, sets = 3) => routine('r1', 'רגליים', exercises, sets).sections

const squat = { name: 'סקוואט', target: reps(10), weight: 60 }

const named = (name: string) => [{ name, target: reps(8) }]

it('names what only this version has and what only the current one has', () => {
  const version = sections([[squat], named('מתח')])
  const current = sections([[squat], named('פולי עליון')])

  expect(differenceLines(version, current)).toEqual(['עם מתח · בלי פולי עליון'])
})

it('keeps a name in English apart from the Hebrew and the numbers around it', () => {
  const version = sections([[{ ...squat, name: 'Squat' }], named('Pull up'), named('Dip')])
  const current = sections([[{ ...squat, name: 'Squat', weight: 70 }]])

  expect(isolatedLines(version, current)).toEqual([
    'עם \u2068Pull up\u2069, \u2068Dip\u2069',
    '\u2068Squat\u2069: 3 סטים · 10 חזרות · 60 ק״ג',
  ])
})

it('leaves out the side that has nothing', () => {
  expect(differenceLines(sections([[squat], named('מתח')]), sections([[squat]]))).toEqual(['עם מתח'])
  expect(differenceLines(sections([[squat]]), sections([[squat], named('מתח')]))).toEqual(['בלי מתח'])
})

it('writes this version’s own numbers for a changed exercise', () => {
  const current = sections([[{ ...squat, weight: 70 }]])

  expect(differenceLines(sections([[squat]], 4), current)).toEqual(['סקוואט: 4 סטים · 10 חזרות · 60 ק״ג'])
  expect(differenceLines(sections([[{ name: 'סקוואט', target: seconds(45) }]], 1), current)).toEqual([
    'סקוואט: סט אחד · 45 שנ׳',
  ])
})

it('marks an amount that is missing with ?', () => {
  expect(differenceLines(sections([[{ ...squat, target: reps(0) }]]), sections([[squat]]))).toEqual([
    'סקוואט: 3 סטים · ? חזרות · 60 ק״ג',
  ])
})

it('joins the numbers of an exercise that appears twice', () => {
  const version = sections([[squat], [{ ...squat, weight: 40 }]])

  expect(differenceLines(version, sections([[squat]]))).toEqual([
    'סקוואט: 3 סטים · 10 חזרות · 60 ק״ג + 3 סטים · 10 חזרות · 40 ק״ג',
  ])
})

it('says so when only the tip differs', () => {
  expect(differenceLines(sections([[squat]]), sections([[{ ...squat, tip: 'גב ישר' }]]))).toEqual(['סקוואט: דגשים אחרים'])
})

it('says so when only the order or the split differs', () => {
  const version = sections([[squat], named('מתח')])
  const current = sections([named('מתח'), [squat]])

  expect(differenceLines(version, current)).toEqual(['אותם תרגילים, סדר או חלוקה אחרים'])
})

it('writes at most 3 names of each kind and counts the rest', () => {
  const names = ['מתח', 'שכיבות סמיכה', 'פלאנק', 'חתירה', 'כפיפות בטן']
  const version = sections([[squat], ...names.map(named)])

  expect(differenceLines(version, sections([[squat]]))).toEqual(['עם מתח, שכיבות סמיכה, פלאנק ועוד 2'])

  const heavier = sections(names.map((name) => [{ name, target: reps(8), weight: 20 }]))

  expect(differenceLines(sections(names.map(named)), heavier)).toEqual([
    'מתח: 3 סטים · 8 חזרות',
    'שכיבות סמיכה: 3 סטים · 8 חזרות',
    'פלאנק: 3 סטים · 8 חזרות',
    'ועוד 2',
  ])
})
