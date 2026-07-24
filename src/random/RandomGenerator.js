import { LifeGrid } from '../simulation/LifeGrid.js'

function hashSeed(seedText) {
  const text = String(seedText || 'conway')
  let hash = 2166136261

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return hash >>> 0
}

function createRandom(seedText) {
  let state = hashSeed(seedText)

  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value))
}

function addSymmetry(points, x, y, width, height, symmetry) {
  const candidates = [[x, y]]

  if (symmetry === 'horizontal' || symmetry === 'four-way') {
    candidates.push([width - 1 - x, y])
  }

  if (symmetry === 'vertical' || symmetry === 'four-way') {
    candidates.push([x, height - 1 - y])
  }

  if (symmetry === 'rotational' || symmetry === 'four-way') {
    candidates.push([width - 1 - x, height - 1 - y])
  }

  for (const [pointX, pointY] of candidates) {
    points.add(`${pointX}:${pointY}`)
  }
}

export class RandomGenerator {
  generate(width, height, settings) {
    const grid = new LifeGrid(width, height)
    const random = createRandom(settings.seed)
    const totalCells = width * height
    const target =
      settings.countMode === 'percentage'
        ? Math.round(totalCells * (Number(settings.amount) / 100))
        : Math.round(Number(settings.amount))

    const safeTarget = clamp(target, 0, totalCells)
    const points = new Set()
    const distribution = settings.distribution ?? 'uniform'
    const symmetry = settings.symmetry ?? 'none'
    const clusterCount = clamp(Number(settings.clusterCount) || 4, 1, 100)
    const clusterRadius = clamp(Number(settings.clusterRadius) || 8, 1, Math.max(width, height))
    const proximity = clamp(Number(settings.proximity) || 50, 0, 100) / 100

    const centers = Array.from({ length: clusterCount }, () => ({
      x: Math.floor(random() * width),
      y: Math.floor(random() * height),
    }))

    const makePoint = () => {
      if (distribution === 'center') {
        const angle = random() * Math.PI * 2
        const radius = Math.sqrt(random()) * Math.min(width, height) * 0.42
        return {
          x: Math.round(width / 2 + Math.cos(angle) * radius),
          y: Math.round(height / 2 + Math.sin(angle) * radius),
        }
      }

      if (distribution === 'clustered') {
        const center = centers[Math.floor(random() * centers.length)]
        const angle = random() * Math.PI * 2
        const radius = Math.pow(random(), 1 + proximity * 3) * clusterRadius
        return {
          x: Math.round(center.x + Math.cos(angle) * radius),
          y: Math.round(center.y + Math.sin(angle) * radius),
        }
      }

      if (distribution === 'sparse') {
        let best = null
        let bestDistance = -1

        for (let attempt = 0; attempt < 12; attempt += 1) {
          const candidate = {
            x: Math.floor(random() * width),
            y: Math.floor(random() * height),
          }

          let minimumDistance = Number.POSITIVE_INFINITY

          for (const point of points) {
            const [pointX, pointY] = point.split(':').map(Number)
            minimumDistance = Math.min(
              minimumDistance,
              Math.hypot(candidate.x - pointX, candidate.y - pointY),
            )
          }

          if (minimumDistance > bestDistance) {
            bestDistance = minimumDistance
            best = candidate
          }
        }

        return best ?? { x: 0, y: 0 }
      }

      return {
        x: Math.floor(random() * width),
        y: Math.floor(random() * height),
      }
    }

    let attempts = 0
    const maximumAttempts = Math.max(1000, safeTarget * 60)

    while (points.size < safeTarget && attempts < maximumAttempts) {
      attempts += 1
      const point = makePoint()
      const x = clamp(point.x, 0, width - 1)
      const y = clamp(point.y, 0, height - 1)
      addSymmetry(points, x, y, width, height, symmetry)

      if (points.size > safeTarget) {
        const overflow = points.size - safeTarget
        const removable = [...points].slice(-overflow)

        for (const pointKey of removable) {
          points.delete(pointKey)
        }
      }
    }

    for (const point of points) {
      const [x, y] = point.split(':').map(Number)
      grid.set(x, y, true)
    }

    return grid
  }
}
