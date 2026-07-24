import { describe, expect, it } from 'vitest'
import { RLECodec } from '../src/patterns/RLECodec.js'
import { cellsToGrid, setupPayload } from '../src/utils/serialization.js'
import { LifeGrid } from '../src/simulation/LifeGrid.js'

describe('import and export round trips', () => {
  it('round-trips setup JSON', () => {
    const grid = new LifeGrid(8, 8)
    grid.set(2, 3, true)
    grid.set(3, 3, true)
    const original = setupPayload(grid, true, 'Round trip')
    const parsed = JSON.parse(JSON.stringify(original))
    const restored = cellsToGrid(parsed.board.width, parsed.board.height, parsed.board.cells)
    expect(restored.equals(grid)).toBe(true)
    expect(parsed.wraparound).toBe(true)
  })

  it('round-trips RLE pattern data', () => {
    const codec = new RLECodec()
    const pattern = {
      id: 'round-trip',
      version: 1,
      builtIn: false,
      name: 'Round trip',
      description: '',
      category: 'custom',
      width: 3,
      height: 3,
      cells: [
        [1, 0],
        [2, 1],
        [0, 2],
        [1, 2],
        [2, 2],
      ],
    }
    const decoded = codec.decode(codec.encode(pattern), { id: 'decoded', name: 'Decoded' })
    expect(decoded.width).toBe(3)
    expect(decoded.height).toBe(3)
    expect(new Set(decoded.cells.map((cell) => cell.join(':')))).toEqual(
      new Set(pattern.cells.map((cell) => cell.join(':'))),
    )
  })
})
