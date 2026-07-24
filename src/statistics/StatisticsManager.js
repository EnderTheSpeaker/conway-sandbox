const DEFAULT_OPTIONS = Object.freeze({
  pointLimit: 600,
  stateLimit: 240,
  memoryLimitBytes: 8 * 1024 * 1024,
  maximumTrackedCells: 40000,
})

function equalCells(left, right) {
  if (left.length !== right.length) {
    return false
  }

  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false
    }
  }

  return true
}

export class StatisticsManager {
  constructor(options = {}) {
    if (typeof options === 'number') {
      options = { pointLimit: options }
    }

    this.options = { ...DEFAULT_OPTIONS, ...options }
    this.reset()
  }

  reset(grid = null, generation = 0) {
    this.points = []
    this.states = new Map()
    this.stateQueue = []
    this.trackedBytes = 0
    this.peak = 0
    this.peakGeneration = generation
    this.status = 'Ready'
    this.cycleDetectionLimited = false

    if (grid) {
      this.record(grid, generation, 0, 0)
    }
  }

  hash(grid) {
    let first = 2166136261
    let second = 2246822519

    for (let index = 0; index < grid.cells.length; index += 1) {
      const value = grid.cells[index]
      first ^= value + (index & 255)
      first = Math.imul(first, 16777619)
      second ^= value + ((index >>> 8) & 255)
      second = Math.imul(second, 3266489917)
    }

    return `${grid.width}x${grid.height}:${first >>> 0}:${second >>> 0}:${grid.countAlive()}`
  }

  canTrackState(grid) {
    return (
      grid.cells.length <= this.options.maximumTrackedCells &&
      grid.cells.byteLength <= this.options.memoryLimitBytes
    )
  }

  findExactPrevious(hash, cells) {
    const records = this.states.get(hash) || []
    return records.find((record) => equalCells(record.cells, cells)) || null
  }

  rememberState(hash, grid, generation) {
    const cells = new Uint8Array(grid.cells)
    const record = { hash, generation, cells }
    const bucket = this.states.get(hash) || []
    bucket.push(record)
    this.states.set(hash, bucket)
    this.stateQueue.push(record)
    this.trackedBytes += cells.byteLength

    while (
      this.stateQueue.length > this.options.stateLimit ||
      this.trackedBytes > this.options.memoryLimitBytes
    ) {
      const oldest = this.stateQueue.shift()
      const oldestBucket = this.states.get(oldest.hash) || []
      const remaining = oldestBucket.filter((entry) => entry !== oldest)

      if (remaining.length > 0) {
        this.states.set(oldest.hash, remaining)
      } else {
        this.states.delete(oldest.hash)
      }

      this.trackedBytes -= oldest.cells.byteLength
      this.cycleDetectionLimited = true
    }
  }

  record(grid, generation, births = 0, deaths = 0) {
    const population = grid.countAlive()
    const point = { generation, population, births, deaths }
    const trackable = this.canTrackState(grid)
    let status = 'Active'

    if (!trackable) {
      this.cycleDetectionLimited = true
    }

    if (population === 0) {
      status = 'Extinct'
    } else if (this.points.length > 0 && births === 0 && deaths === 0) {
      status = 'Stable'
    } else if (trackable) {
      const hash = this.hash(grid)
      const previous = this.findExactPrevious(hash, grid.cells)

      if (previous) {
        const period = generation - previous.generation
        status = period === 1 ? 'Stable' : `Repeating cycle (period ${period})`
      }

      this.rememberState(hash, grid, generation)
    }

    if (status === 'Active' && this.points.length > 0) {
      const previousPopulation = this.points[this.points.length - 1].population
      status =
        population > previousPopulation
          ? `Growing (+${population - previousPopulation})`
          : population < previousPopulation
            ? `Declining (${population - previousPopulation})`
            : 'Population unchanged'
    }

    if (this.cycleDetectionLimited && !status.startsWith('Repeating') && status !== 'Stable') {
      status = `${status} Â· cycle detection limited`
    }

    this.points.push(point)

    if (this.points.length > this.options.pointLimit) {
      this.points.shift()
    }

    if (population > this.peak) {
      this.peak = population
      this.peakGeneration = generation
    }

    this.status = status
    return this.summary()
  }

  summary() {
    return {
      peak: this.peak,
      peakGeneration: this.peakGeneration,
      status: this.status,
      points: this.points,
      trackedStates: this.stateQueue.length,
      trackedBytes: this.trackedBytes,
      cycleDetectionLimited: this.cycleDetectionLimited,
    }
  }
}
