export class Camera {
  constructor() {
    this.x = 0
    this.y = 0
    this.zoom = 14
    this.minZoom = 3
    this.maxZoom = 48
  }

  screenToGrid(screenX, screenY) {
    return {
      x: Math.floor((screenX - this.x) / this.zoom),
      y: Math.floor((screenY - this.y) / this.zoom),
    }
  }

  pan(deltaX, deltaY) {
    this.x += deltaX
    this.y += deltaY
  }

  zoomAt(factor, screenX, screenY) {
    const previousZoom = this.zoom
    const nextZoom = Math.min(this.maxZoom, Math.max(this.minZoom, previousZoom * factor))

    if (nextZoom === previousZoom) {
      return
    }

    const gridX = (screenX - this.x) / previousZoom
    const gridY = (screenY - this.y) / previousZoom

    this.zoom = nextZoom
    this.x = screenX - gridX * nextZoom
    this.y = screenY - gridY * nextZoom
  }

  fit(canvasWidth, canvasHeight, gridWidth, gridHeight, padding = 24) {
    const availableWidth = Math.max(1, canvasWidth - padding * 2)
    const availableHeight = Math.max(1, canvasHeight - padding * 2)
    this.zoom = Math.min(
      this.maxZoom,
      Math.max(this.minZoom, Math.min(availableWidth / gridWidth, availableHeight / gridHeight)),
    )

    this.x = (canvasWidth - gridWidth * this.zoom) / 2
    this.y = (canvasHeight - gridHeight * this.zoom) / 2
  }
}
