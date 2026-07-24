import { describe, expect, it } from 'vitest'
import {
  BUILT_IN_PATTERNS,
  cropPattern,
  transformPattern,
  validatePattern,
} from '../src/patterns/PatternLibrary.js'

describe('PatternLibrary', () => {
  it('contains valid built-in patterns', () => {
    expect(BUILT_IN_PATTERNS.length).toBeGreaterThanOrEqual(15)

    for (const pattern of BUILT_IN_PATTERNS) {
      expect(validatePattern(pattern)).toBe(true)
    }
  })

  it('rotates a glider without losing cells', () => {
    const glider = BUILT_IN_PATTERNS.find((pattern) => pattern.id === 'glider')
    const rotated = transformPattern(glider, 'rotate-right')

    expect(rotated.cells.length).toBe(glider.cells.length)
    expect(rotated.width).toBe(glider.height)
    expect(rotated.height).toBe(glider.width)
    expect(validatePattern(rotated)).toBe(true)
  })

  it('crops empty borders around a custom pattern', () => {
    const cropped = cropPattern({
      id: 'test',
      name: 'Test',
      width: 10,
      height: 10,
      cells: [
        [4, 4],
        [5, 4],
        [4, 5],
      ],
    })

    expect(cropped.width).toBe(2)
    expect(cropped.height).toBe(2)
    expect(cropped.cells).toContainEqual([0, 0])
  })
})
