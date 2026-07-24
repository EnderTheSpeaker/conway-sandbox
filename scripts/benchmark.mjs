/* global console */

import { performance } from 'node:perf_hooks'
import { LifeEngine } from '../src/simulation/LifeEngine.js'
import { LifeGrid } from '../src/simulation/LifeGrid.js'

function seededGrid(width, height, density) {
  const grid = new LifeGrid(width, height)
  let state = 123456789

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      if (state / 4294967296 < density) grid.set(x, y, true)
    }
  }

  return grid
}

for (const scenario of [
  { width: 80, height: 50, density: 0.2, generations: 200 },
  { width: 250, height: 250, density: 0.08, generations: 50 },
  { width: 500, height: 500, density: 0.02, generations: 20 },
]) {
  const engine = new LifeEngine(seededGrid(scenario.width, scenario.height, scenario.density))
  const start = performance.now()

  for (let index = 0; index < scenario.generations; index += 1) engine.step()

  const duration = performance.now() - start
  console.log(
    `${scenario.width}x${scenario.height}, ${scenario.generations} generations: ${duration.toFixed(1)} ms`,
  )
}
