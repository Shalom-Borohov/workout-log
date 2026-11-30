import { describe, expect, it } from 'vitest'
import { arrangeSections } from '../../src/domain/routineEdit'
import type { RoutineSection } from '../../src/domain/types'
import { reps, routineExercise } from '../helpers/workouts'

const squat = { id: 'i1', sets: null, exercises: [routineExercise({ name: 'סקוואט', target: reps(12) })] }

const warmUp: RoutineSection = { id: 's1', name: 'חימום', sets: 2, items: [] }

const main: RoutineSection = { id: 's2', name: 'עיקרי', sets: 3, items: [squat] }

const finisher: RoutineSection = { id: 's3', name: 'סיום', sets: 1, items: [] }

describe('arrangeSections', () => {
  it('puts the sections in the arranged order', () => {
    expect(arrangeSections([warmUp, main, finisher], [finisher, warmUp, main])).toEqual([finisher, warmUp, main])
  })

  it('keeps the stored version of a section that changed after it was arranged', () => {
    const renamed = { ...warmUp, name: 'הכנה' }

    expect(arrangeSections([renamed, main], [main, warmUp])).toEqual([main, renamed])
  })

  it('keeps a section that was added while arranging', () => {
    const added: RoutineSection = { id: 'new', name: 'חלק חדש', sets: 3, items: [] }

    expect(arrangeSections([warmUp, main], [added, warmUp, main])).toEqual([added, warmUp, main])
  })

  it('keeps a stored section the arrangement never saw, at the end', () => {
    expect(arrangeSections([warmUp, main, finisher], [main, warmUp])).toEqual([main, warmUp, finisher])
  })
})
