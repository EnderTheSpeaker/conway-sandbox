import { describe, expect, it } from 'vitest'
import { LifeGrid } from '../src/simulation/LifeGrid.js'
import { cellsToGrid, framePayload, gridToCells, setupPayload } from '../src/utils/serialization.js'

describe('serialization', () => {
  it('round trips a grid', () => {
    const grid = new LifeGrid(10, 10)
    grid.set(2, 3, true)
    grid.set(7, 8, true)
    expect(cellsToGrid(10, 10, gridToCells(grid)).equals(grid)).toBe(true)
  })

  it('creates versioned payloads', () => {
    const grid = new LifeGrid(5, 5)
    expect(setupPayload(grid, true).version).toBe(1)
    expect(framePayload(grid, 4).generation).toBe(4)
  })
})
