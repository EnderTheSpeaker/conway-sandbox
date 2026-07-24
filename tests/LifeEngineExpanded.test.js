import { describe, expect, it } from 'vitest'
import { LifeEngine } from '../src/simulation/LifeEngine.js'
import { LifeGrid } from '../src/simulation/LifeGrid.js'

function gridWith(width, height, cells) {
  const grid = new LifeGrid(width, height)
  for (const [x, y] of cells) grid.set(x, y, true)
  return grid
}

describe('LifeEngine expanded behavior', () => {
  it('reports births and deaths for a blinker', () => {
    const engine = new LifeEngine(
      gridWith(7, 7, [
        [2, 3],
        [3, 3],
        [4, 3],
      ]),
    )
    const result = engine.step()
    expect(result.births).toBe(2)
    expect(result.deaths).toBe(2)
    expect(result.living).toBe(3)
    expect(engine.grid.get(3, 2)).toBe(1)
    expect(engine.grid.get(3, 4)).toBe(1)
  })

  it('does not wrap edges unless enabled', () => {
    const cells = [
      [0, 0],
      [0, 4],
      [4, 0],
    ]
    const normal = new LifeEngine(gridWith(5, 5, cells), false)
    const wrapped = new LifeEngine(gridWith(5, 5, cells), true)
    normal.step()
    wrapped.step()
    expect(normal.grid.get(4, 4)).toBe(0)
    expect(wrapped.grid.get(4, 4)).toBe(1)
  })

  it('preserves a block through a long simulation', () => {
    const engine = new LifeEngine(
      gridWith(20, 20, [
        [9, 9],
        [10, 9],
        [9, 10],
        [10, 10],
      ]),
    )
    for (let generation = 0; generation < 1000; generation += 1) engine.step()
    expect(engine.grid.countAlive()).toBe(4)
    expect(engine.generation).toBe(1000)
  })

  it('allows a lone cell to become extinct', () => {
    const engine = new LifeEngine(gridWith(5, 5, [[2, 2]]))
    const result = engine.step()
    expect(result.living).toBe(0)
    expect(result.deaths).toBe(1)
  })
})
