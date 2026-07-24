import { describe, expect, it } from 'vitest'
import { RandomGenerator } from '../src/random/RandomGenerator.js'

const settings = {
  countMode: 'exact',
  amount: 40,
  seed: 'repeatable',
  distribution: 'clustered',
  proximity: 70,
  clusterCount: 4,
  clusterRadius: 6,
  symmetry: 'none',
}

describe('RandomGenerator', () => {
  it('produces repeatable boards from the same seed', () => {
    const generator = new RandomGenerator()
    const first = generator.generate(40, 30, settings)
    const second = generator.generate(40, 30, settings)

    expect(first.equals(second)).toBe(true)
  })

  it('honors exact cell counts without symmetry', () => {
    const generator = new RandomGenerator()
    const grid = generator.generate(40, 30, settings)

    expect(grid.countAlive()).toBe(40)
  })
})
