import { describe, expect, it } from 'vitest'
import { LifeGrid } from '../src/simulation/LifeGrid.js'

describe('LifeGrid', () => {
  it('stores and counts living cells', () => {
    const grid = new LifeGrid(10, 10)
    grid.set(2, 3, true)
    grid.set(4, 5, true)

    expect(grid.get(2, 3)).toBe(1)
    expect(grid.get(4, 5)).toBe(1)
    expect(grid.countAlive()).toBe(2)
  })

  it('creates independent clones', () => {
    const grid = new LifeGrid(10, 10)
    grid.set(1, 1, true)
    const clone = grid.clone()
    clone.set(2, 2, true)

    expect(grid.countAlive()).toBe(1)
    expect(clone.countAlive()).toBe(2)
  })

  it('preserves centered content when resized', () => {
    const grid = new LifeGrid(10, 10)
    grid.set(5, 5, true)
    const resized = grid.resize(20, 20)

    expect(resized.get(10, 10)).toBe(1)
  })
})
