import { LifeGrid } from './LifeGrid.js'

export class LifeEngine {
  constructor(grid = new LifeGrid(), wraparound = false) {
    this.grid = grid
    this.wraparound = Boolean(wraparound)
    this.generation = 0
  }

  normalizeCoordinate(value, size) {
    return (value + size) % size
  }

  countNeighbors(x, y) {
    let total = 0

    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        if (offsetX === 0 && offsetY === 0) {
          continue
        }

        let checkX = x + offsetX
        let checkY = y + offsetY

        if (this.wraparound) {
          checkX = this.normalizeCoordinate(checkX, this.grid.width)
          checkY = this.normalizeCoordinate(checkY, this.grid.height)
          total += this.grid.get(checkX, checkY)
        } else if (this.grid.inBounds(checkX, checkY)) {
          total += this.grid.get(checkX, checkY)
        }
      }
    }

    return total
  }

  step() {
    const next = new LifeGrid(this.grid.width, this.grid.height)
    const neighborCounts = new Uint8Array(this.grid.cells.length)
    const candidates = new Set()
    let births = 0
    let deaths = 0

    for (const index of this.grid.aliveIndices) {
      const { x, y } = this.grid.coordinates(index)
      candidates.add(index)

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) {
            continue
          }

          let checkX = x + offsetX
          let checkY = y + offsetY

          if (this.wraparound) {
            checkX = this.normalizeCoordinate(checkX, this.grid.width)
            checkY = this.normalizeCoordinate(checkY, this.grid.height)
          } else if (!this.grid.inBounds(checkX, checkY)) {
            continue
          }

          const candidateIndex = this.grid.index(checkX, checkY)
          neighborCounts[candidateIndex] += 1
          candidates.add(candidateIndex)
        }
      }
    }

    for (const index of candidates) {
      const alive = this.grid.cells[index] === 1
      const neighbors = neighborCounts[index]
      const nextAlive = neighbors === 3 || (alive && neighbors === 2)

      if (nextAlive) {
        const { x, y } = this.grid.coordinates(index)
        next.set(x, y, true)
      }

      if (!alive && nextAlive) {
        births += 1
      } else if (alive && !nextAlive) {
        deaths += 1
      }
    }

    this.grid = next
    this.generation += 1

    return {
      births,
      deaths,
      living: next.countAlive(),
      generation: this.generation,
    }
  }

  reset(grid) {
    this.grid = grid.clone()
    this.generation = 0
  }
}
