import { describe, expect, it } from 'vitest'
import { LifeGrid } from '../src/simulation/LifeGrid.js'
import { StatisticsManager } from '../src/statistics/StatisticsManager.js'

function grid(cells, size = 8) {
  const result = new LifeGrid(size, size)
  for (const [x, y] of cells) result.set(x, y, true)
  return result
}

describe('StatisticsManager limits and detection', () => {
  it('detects stable, extinct, and repeating states', () => {
    const manager = new StatisticsManager()
    const block = grid([
      [2, 2],
      [3, 2],
      [2, 3],
      [3, 3],
    ])
    manager.reset(block, 0)
    expect(manager.record(block, 1, 0, 0).status).toBe('Stable')

    const empty = grid([])
    expect(manager.record(empty, 2, 0, 4).status).toBe('Extinct')

    const first = grid([
      [2, 3],
      [3, 3],
      [4, 3],
    ])
    const second = grid([
      [3, 2],
      [3, 3],
      [3, 4],
    ])
    manager.reset(first, 0)
    manager.record(second, 1, 2, 2)
    expect(manager.record(first, 2, 2, 2).status).toBe('Repeating cycle (period 2)')
  })

  it('bounds state memory and reports limited detection', () => {
    const manager = new StatisticsManager({
      pointLimit: 4,
      stateLimit: 2,
      memoryLimitBytes: 128,
      maximumTrackedCells: 64,
    })

    for (let generation = 0; generation < 8; generation += 1) {
      manager.record(grid([[generation % 6, 1]]), generation, 1, 1)
    }

    const summary = manager.summary()
    expect(summary.points.length).toBeLessThanOrEqual(4)
    expect(summary.trackedStates).toBeLessThanOrEqual(2)
    expect(summary.cycleDetectionLimited).toBe(true)
  })

  it('disables exact cycle tracking for oversized boards', () => {
    const manager = new StatisticsManager({ maximumTrackedCells: 25 })
    const summary = manager.record(new LifeGrid(10, 10), 0)
    expect(summary.cycleDetectionLimited).toBe(true)
  })
})
