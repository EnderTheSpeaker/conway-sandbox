import { describe, expect, it } from 'vitest'
import { LifeEngine } from '../src/simulation/LifeEngine.js'
import { LifeGrid } from '../src/simulation/LifeGrid.js'

describe('LifeEngine', () => {
  it('keeps a block stable', () => {
    const grid = new LifeGrid(8, 8)
    grid.set(3, 3, true)
    grid.set(4, 3, true)
    grid.set(3, 4, true)
    grid.set(4, 4, true)

    const engine = new LifeEngine(grid)
    const before = engine.grid.clone()
    engine.step()

    expect(engine.grid.equals(before)).toBe(true)
  })

  it('oscillates a blinker', () => {
    const grid = new LifeGrid(9, 9)
    grid.set(3, 4, true)
    grid.set(4, 4, true)
    grid.set(5, 4, true)

    const engine = new LifeEngine(grid)
    engine.step()

    expect(engine.grid.get(4, 3)).toBe(1)
    expect(engine.grid.get(4, 4)).toBe(1)
    expect(engine.grid.get(4, 5)).toBe(1)
    expect(engine.grid.countAlive()).toBe(3)
  })

  it('supports wraparound neighbors', () => {
    const grid = new LifeGrid(5, 5)
    grid.set(4, 4, true)
    grid.set(0, 4, true)
    grid.set(4, 0, true)

    const engine = new LifeEngine(grid, true)
    engine.step()

    expect(engine.grid.get(0, 0)).toBe(1)
  })
})
