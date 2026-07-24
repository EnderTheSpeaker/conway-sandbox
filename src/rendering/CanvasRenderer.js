export class CanvasRenderer {
  constructor(canvas, camera) {
    this.canvas = canvas
    this.context = canvas.getContext('2d', { alpha: false })
    this.camera = camera
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas)
    this.resize()
  }

  resize() {
    const rectangle = this.canvas.getBoundingClientRect()
    const ratio = window.devicePixelRatio || 1
    const width = Math.max(1, Math.round(rectangle.width * ratio))
    const height = Math.max(1, Math.round(rectangle.height * ratio))

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }

    this.context.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  drawLiveCells(grid, bounds, cellSize) {
    const { startX, startY, endX, endY } = bounds
    const visibleArea = Math.max(0, endX - startX) * Math.max(0, endY - startY)
    const useSparseIteration = grid.countAlive() < visibleArea * 0.45

    if (useSparseIteration) {
      for (const index of grid.aliveIndices) {
        const { x, y } = grid.coordinates(index)

        if (x < startX || x >= endX || y < startY || y >= endY) {
          continue
        }

        this.drawCell(x, y, cellSize)
      }

      return
    }

    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        if (grid.get(x, y)) {
          this.drawCell(x, y, cellSize)
        }
      }
    }
  }

  drawCell(x, y, cellSize) {
    this.context.fillRect(
      this.camera.x + x * cellSize + 1,
      this.camera.y + y * cellSize + 1,
      Math.max(1, cellSize - 2),
      Math.max(1, cellSize - 2),
    )
  }

  draw(grid, preview = null) {
    const rectangle = this.canvas.getBoundingClientRect()
    const width = rectangle.width
    const height = rectangle.height
    const context = this.context
    const cellSize = this.camera.zoom

    context.fillStyle = '#0d131c'
    context.fillRect(0, 0, width, height)

    const bounds = {
      startX: Math.max(0, Math.floor(-this.camera.x / cellSize)),
      startY: Math.max(0, Math.floor(-this.camera.y / cellSize)),
      endX: Math.min(grid.width, Math.ceil((width - this.camera.x) / cellSize)),
      endY: Math.min(grid.height, Math.ceil((height - this.camera.y) / cellSize)),
    }

    context.fillStyle = '#70e1b2'
    this.drawLiveCells(grid, bounds, cellSize)

    if (preview?.pattern && preview.cell) {
      context.save()
      context.globalAlpha = 0.48
      context.fillStyle = '#ffe08a'

      for (const [offsetX, offsetY] of preview.pattern.cells) {
        const x = preview.cell.x + offsetX
        const y = preview.cell.y + offsetY

        if (!grid.inBounds(x, y)) {
          continue
        }

        this.drawCell(x, y, cellSize)
      }

      context.restore()
    }

    if (cellSize >= 8) {
      context.beginPath()
      context.strokeStyle = 'rgba(120, 145, 175, 0.16)'
      context.lineWidth = 1

      for (let x = bounds.startX; x <= bounds.endX; x += 1) {
        const screenX = Math.round(this.camera.x + x * cellSize) + 0.5
        context.moveTo(screenX, this.camera.y + bounds.startY * cellSize)
        context.lineTo(screenX, this.camera.y + bounds.endY * cellSize)
      }

      for (let y = bounds.startY; y <= bounds.endY; y += 1) {
        const screenY = Math.round(this.camera.y + y * cellSize) + 0.5
        context.moveTo(this.camera.x + bounds.startX * cellSize, screenY)
        context.lineTo(this.camera.x + bounds.endX * cellSize, screenY)
      }

      context.stroke()
    }

    context.strokeStyle = 'rgba(112, 225, 178, 0.55)'
    context.lineWidth = 2
    context.strokeRect(this.camera.x, this.camera.y, grid.width * cellSize, grid.height * cellSize)
  }
}
