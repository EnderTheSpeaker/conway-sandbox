import { describe, expect, it } from 'vitest'
import { RLECodec } from '../src/patterns/RLECodec.js'

describe('RLECodec', () => {
  it('round trips a glider', () => {
    const codec = new RLECodec()
    const pattern = {
      id: 'glider',
      name: 'Glider',
      description: '',
      category: 'spaceship',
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
    const decoded = codec.decode(codec.encode(pattern), { name: 'Glider' })
    expect(decoded.cells).toHaveLength(5)
    expect(decoded.width).toBe(3)
    expect(decoded.height).toBe(3)
  })
})
