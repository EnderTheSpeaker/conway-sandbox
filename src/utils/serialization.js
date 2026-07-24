import { LifeGrid } from '../simulation/LifeGrid.js'

export function gridToCells(grid) {
  const cells = []
  for (let y = 0; y < grid.height; y += 1) {
    for (let x = 0; x < grid.width; x += 1) {
      if (grid.get(x, y)) cells.push([x, y])
    }
  }
  return cells
}

export function cellsToGrid(width, height, cells) {
  const grid = new LifeGrid(width, height)
  for (const [x, y] of cells) grid.set(x, y, true)
  return grid
}

export function setupPayload(grid, wraparound, title = 'Untitled Setup') {
  return {
    id: `setup-${Date.now()}`,
    type: 'conway-setup',
    version: 1,
    title,
    createdAt: new Date().toISOString(),
    wraparound: Boolean(wraparound),
    board: { width: grid.width, height: grid.height, cells: gridToCells(grid) },
  }
}

export function framePayload(grid, generation, births = 0, deaths = 0) {
  return { generation, births, deaths, cells: gridToCells(grid) }
}
