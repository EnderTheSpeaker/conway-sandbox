function uniqueCells(cells) {
  return [...new Set(cells.map(([x, y]) => `${x}:${y}`))].map((key) => key.split(':').map(Number))
}

function normalizePattern(pattern) {
  const cells = uniqueCells(pattern.cells)

  if (cells.length === 0) {
    return {
      ...pattern,
      width: Math.max(1, pattern.width ?? 1),
      height: Math.max(1, pattern.height ?? 1),
      cells: [],
    }
  }

  const minimumX = Math.min(...cells.map(([x]) => x))
  const minimumY = Math.min(...cells.map(([, y]) => y))
  const shifted = cells.map(([x, y]) => [x - minimumX, y - minimumY])
  const width = Math.max(...shifted.map(([x]) => x)) + 1
  const height = Math.max(...shifted.map(([, y]) => y)) + 1

  return {
    ...pattern,
    width,
    height,
    cells: shifted,
  }
}

function createBuiltIn(id, name, category, description, cells) {
  return Object.freeze(
    normalizePattern({
      id,
      version: 1,
      builtIn: true,
      name,
      category,
      description,
      cells,
    }),
  )
}

export const BUILT_IN_PATTERNS = Object.freeze([
  createBuiltIn('block', 'Block', 'still-life', 'A four-cell still life.', [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]),
  createBuiltIn('beehive', 'Beehive', 'still-life', 'A six-cell still life.', [
    [1, 0],
    [2, 0],
    [0, 1],
    [3, 1],
    [1, 2],
    [2, 2],
  ]),
  createBuiltIn('loaf', 'Loaf', 'still-life', 'A seven-cell still life.', [
    [1, 0],
    [2, 0],
    [0, 1],
    [3, 1],
    [1, 2],
    [3, 2],
    [2, 3],
  ]),
  createBuiltIn('boat', 'Boat', 'still-life', 'A compact five-cell still life.', [
    [0, 0],
    [1, 0],
    [0, 1],
    [2, 1],
    [1, 2],
  ]),
  createBuiltIn('tub', 'Tub', 'still-life', 'A diamond-shaped still life.', [
    [1, 0],
    [0, 1],
    [2, 1],
    [1, 2],
  ]),
  createBuiltIn('blinker', 'Blinker', 'oscillator', 'The smallest oscillator.', [
    [0, 0],
    [1, 0],
    [2, 0],
  ]),
  createBuiltIn('toad', 'Toad', 'oscillator', 'A period-two oscillator.', [
    [1, 0],
    [2, 0],
    [3, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ]),
  createBuiltIn('beacon', 'Beacon', 'oscillator', 'Two blocks that pulse apart.', [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 2],
    [3, 2],
    [2, 3],
    [3, 3],
  ]),
  createBuiltIn('pulsar', 'Pulsar', 'oscillator', 'A large period-three oscillator.', [
    [2, 0],
    [3, 0],
    [4, 0],
    [8, 0],
    [9, 0],
    [10, 0],
    [0, 2],
    [5, 2],
    [7, 2],
    [12, 2],
    [0, 3],
    [5, 3],
    [7, 3],
    [12, 3],
    [0, 4],
    [5, 4],
    [7, 4],
    [12, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [8, 5],
    [9, 5],
    [10, 5],
    [2, 7],
    [3, 7],
    [4, 7],
    [8, 7],
    [9, 7],
    [10, 7],
    [0, 8],
    [5, 8],
    [7, 8],
    [12, 8],
    [0, 9],
    [5, 9],
    [7, 9],
    [12, 9],
    [0, 10],
    [5, 10],
    [7, 10],
    [12, 10],
    [2, 12],
    [3, 12],
    [4, 12],
    [8, 12],
    [9, 12],
    [10, 12],
  ]),
  createBuiltIn('pentadecathlon', 'Pentadecathlon', 'oscillator', 'A period-fifteen oscillator.', [
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
    [6, 0],
    [7, 0],
    [8, 0],
    [9, 0],
    [0, 1],
    [1, 1],
    [3, 1],
    [4, 1],
    [5, 1],
    [6, 1],
    [8, 1],
    [9, 1],
    [10, 1],
    [11, 1],
    [2, 2],
    [3, 2],
    [4, 2],
    [5, 2],
    [6, 2],
    [7, 2],
    [8, 2],
    [9, 2],
  ]),
  createBuiltIn('glider', 'Glider', 'spaceship', 'A small diagonal spaceship.', [
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ]),
  createBuiltIn('lwss', 'Lightweight Spaceship', 'spaceship', 'A small orthogonal spaceship.', [
    [1, 0],
    [4, 0],
    [0, 1],
    [0, 2],
    [4, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
  ]),
  createBuiltIn('mwss', 'Middleweight Spaceship', 'spaceship', 'A medium orthogonal spaceship.', [
    [2, 0],
    [5, 0],
    [0, 1],
    [0, 2],
    [5, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
    [4, 3],
  ]),
  createBuiltIn('hwss', 'Heavyweight Spaceship', 'spaceship', 'A large orthogonal spaceship.', [
    [2, 0],
    [3, 0],
    [6, 0],
    [0, 1],
    [0, 2],
    [6, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
    [4, 3],
    [5, 3],
  ]),
  createBuiltIn(
    'r-pentomino',
    'R-pentomino',
    'methuselah',
    'A tiny pattern with a long chaotic life.',
    [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
  ),
  createBuiltIn(
    'acorn',
    'Acorn',
    'methuselah',
    'Seven cells that evolve for thousands of generations.',
    [
      [1, 0],
      [3, 1],
      [0, 2],
      [1, 2],
      [4, 2],
      [5, 2],
      [6, 2],
    ],
  ),
  createBuiltIn(
    'diehard',
    'Diehard',
    'methuselah',
    'A pattern that vanishes after 130 generations.',
    [
      [6, 0],
      [0, 1],
      [1, 1],
      [1, 2],
      [5, 2],
      [6, 2],
      [7, 2],
    ],
  ),
  createBuiltIn(
    'gosper-gun',
    'Gosper Glider Gun',
    'gun',
    'A repeating machine that emits gliders.',
    [
      [24, 0],
      [22, 1],
      [24, 1],
      [12, 2],
      [13, 2],
      [20, 2],
      [21, 2],
      [34, 2],
      [35, 2],
      [11, 3],
      [15, 3],
      [20, 3],
      [21, 3],
      [34, 3],
      [35, 3],
      [0, 4],
      [1, 4],
      [10, 4],
      [16, 4],
      [20, 4],
      [21, 4],
      [0, 5],
      [1, 5],
      [10, 5],
      [14, 5],
      [16, 5],
      [17, 5],
      [22, 5],
      [24, 5],
      [10, 6],
      [16, 6],
      [24, 6],
      [11, 7],
      [15, 7],
      [12, 8],
      [13, 8],
    ],
  ),
])

export function transformPattern(pattern, operation) {
  let cells
  let width
  let height

  if (operation === 'rotate-right') {
    width = pattern.height
    height = pattern.width
    cells = pattern.cells.map(([x, y]) => [pattern.height - 1 - y, x])
  } else if (operation === 'rotate-left') {
    width = pattern.height
    height = pattern.width
    cells = pattern.cells.map(([x, y]) => [y, pattern.width - 1 - x])
  } else if (operation === 'flip-horizontal') {
    width = pattern.width
    height = pattern.height
    cells = pattern.cells.map(([x, y]) => [pattern.width - 1 - x, y])
  } else if (operation === 'flip-vertical') {
    width = pattern.width
    height = pattern.height
    cells = pattern.cells.map(([x, y]) => [x, pattern.height - 1 - y])
  } else {
    return { ...pattern, cells: pattern.cells.map((cell) => [...cell]) }
  }

  return {
    ...pattern,
    width,
    height,
    cells,
  }
}

export function cropPattern(pattern) {
  return normalizePattern(pattern)
}

export function validatePattern(pattern) {
  if (!pattern || typeof pattern !== 'object') {
    return false
  }

  if (!Number.isInteger(pattern.width) || !Number.isInteger(pattern.height)) {
    return false
  }

  if (pattern.width < 1 || pattern.height < 1 || !Array.isArray(pattern.cells)) {
    return false
  }

  const seen = new Set()

  for (const cell of pattern.cells) {
    if (!Array.isArray(cell) || cell.length !== 2) {
      return false
    }

    const [x, y] = cell

    if (!Number.isInteger(x) || !Number.isInteger(y)) {
      return false
    }

    if (x < 0 || y < 0 || x >= pattern.width || y >= pattern.height) {
      return false
    }

    const key = `${x}:${y}`

    if (seen.has(key)) {
      return false
    }

    seen.add(key)
  }

  return true
}
