import { describe, expect, it } from 'vitest'
import { BUILT_IN_PATTERNS, validatePattern } from '../src/patterns/PatternLibrary.js'
import { EXTRA_PATTERNS } from '../src/patterns/ExpandedPatterns.js'

const patterns = [...BUILT_IN_PATTERNS, ...EXTRA_PATTERNS]

describe('complete built-in pattern catalog', () => {
  it('contains valid unique patterns and cells', () => {
    const ids = new Set()

    for (const pattern of patterns) {
      expect(validatePattern(pattern), pattern.name).toBe(true)
      expect(ids.has(pattern.id), `duplicate id ${pattern.id}`).toBe(false)
      ids.add(pattern.id)

      const cells = new Set(pattern.cells.map(([x, y]) => `${x}:${y}`))
      expect(cells.size, `duplicate cells in ${pattern.name}`).toBe(pattern.cells.length)
      expect(pattern.width).toBeGreaterThan(0)
      expect(pattern.height).toBeGreaterThan(0)
      expect(pattern.name.trim()).not.toBe('')
      expect(pattern.category.trim()).not.toBe('')
    }
  })

  it('provides valid period metadata when supplied', () => {
    for (const pattern of patterns.filter((item) => item.period !== undefined)) {
      const period = Number(pattern.period)
      expect(Number.isInteger(period), pattern.name).toBe(true)
      expect(period, pattern.name).toBeGreaterThanOrEqual(0)
    }
  })
})
