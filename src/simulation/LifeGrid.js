export class LifeGrid {
  constructor(width = 80, height = 50, cells = null) {
    this.width = LifeGrid.validateDimension(width, 'width')
    this.height = LifeGrid.validateDimension(height, 'height')
    const expectedLength = this.width * this.height

    if (cells !== null) {
      if (!(cells instanceof Uint8Array) || cells.length !== expectedLength) {
        throw new TypeError('cells must be a Uint8Array matching the grid dimensions')
      }

      this.cells = new Uint8Array(cells)
    } else {
      this.cells = new Uint8Array(expectedLength)
    }

    this.aliveIndices = new Set()

    for (let index = 0; index < this.cells.length; index += 1) {
      if (this.cells[index]) {
        this.aliveIndices.add(index)
      }
    }
  }

  static validateDimension(value, name) {
    const number = Number(value)

    if (!Number.isInteger(number) || number < 5 || number > 500) {
      throw new RangeError(`${name} must be an integer from 5 to 500`)
    }

    return number
  }

  index(x, y) {
    return y * this.width + x
  }

  coordinates(index) {
    return {
      x: index % this.width,
      y: Math.floor(index / this.width),
    }
  }

  inBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height
  }

  get(x, y) {
    if (!this.inBounds(x, y)) {
      return 0
    }

    return this.cells[this.index(x, y)]
  }

  set(x, y, alive) {
    if (!this.inBounds(x, y)) {
      return false
    }

    const index = this.index(x, y)
    const nextValue = alive ? 1 : 0
    const changed = this.cells[index] !== nextValue

    if (!changed) {
      return false
    }

    this.cells[index] = nextValue

    if (nextValue) {
      this.aliveIndices.add(index)
    } else {
      this.aliveIndices.delete(index)
    }

    return true
  }

  toggle(x, y) {
    if (!this.inBounds(x, y)) {
      return false
    }

    return this.set(x, y, !this.get(x, y))
  }

  clear() {
    this.cells.fill(0)
    this.aliveIndices.clear()
  }

  countAlive() {
    return this.aliveIndices.size
  }

  clone() {
    return new LifeGrid(this.width, this.height, this.cells)
  }

  equals(other) {
    if (!(other instanceof LifeGrid)) {
      return false
    }

    if (this.width !== other.width || this.height !== other.height) {
      return false
    }

    if (this.aliveIndices.size !== other.aliveIndices.size) {
      return false
    }

    for (const index of this.aliveIndices) {
      if (!other.cells[index]) {
        return false
      }
    }

    return true
  }

  resize(width, height) {
    const nextWidth = LifeGrid.validateDimension(width, 'width')
    const nextHeight = LifeGrid.validateDimension(height, 'height')
    const next = new LifeGrid(nextWidth, nextHeight)

    const offsetX = Math.floor((nextWidth - this.width) / 2)
    const offsetY = Math.floor((nextHeight - this.height) / 2)

    for (const index of this.aliveIndices) {
      const { x, y } = this.coordinates(index)
      next.set(x + offsetX, y + offsetY, true)
    }

    return next
  }
}
