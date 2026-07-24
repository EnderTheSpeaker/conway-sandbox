import { describe, expect, it } from 'vitest'
import { HistoryManager } from '../src/history/HistoryManager.js'
import { LifeGrid } from '../src/simulation/LifeGrid.js'

function state(value, generation = 0) {
  const grid = new LifeGrid(5, 5)
  grid.set(value, value, true)
  return { grid, generation, births: 0, deaths: 0 }
}

describe('HistoryManager', () => {
  it('moves backward and forward through simulation states', () => {
    const history = new HistoryManager(20)
    history.clearAll(state(1, 0))
    history.pushGeneration(state(2, 1))

    expect(history.stepBackward().generation).toBe(0)
    expect(history.stepForward().generation).toBe(1)
  })

  it('tracks edit undo and redo', () => {
    const history = new HistoryManager(20)
    const before = state(1)
    const after = state(2)
    history.clearAll(before)
    history.recordEdit(before, after)

    expect(history.undoEdit(after).grid.get(1, 1)).toBe(1)
    expect(history.redoEdit(before).grid.get(2, 2)).toBe(1)
  })
})
