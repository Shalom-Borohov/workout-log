import { describe, expect, it } from 'vitest'
import { weightPatch, weightText } from '../../src/domain/numberInput'

describe('weight input', () => {
  it('saves a typed 0 kg as no weight', () => {
    expect(weightPatch('0')).toEqual({ weight: null })
    expect(weightPatch('0.0')).toEqual({ weight: null })
    expect(weightPatch('2.5')).toEqual({ weight: 2.5 })
  })

  it('shows a weight saved as 0 kg as an empty field', () => {
    expect(weightText(0)).toBe('')
    expect(weightText(20)).toBe('20')
  })
})
