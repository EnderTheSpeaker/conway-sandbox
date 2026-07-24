export class InputManager {
  constructor(canvas, camera, callbacks) {
    this.canvas = canvas
    this.camera = camera
    this.callbacks = callbacks
    this.pointerMode = null
    this.lastPointer = null
    this.pointers = new Map()
    this.lastPinchDistance = null
    this.gestureActive = false

    canvas.addEventListener('contextmenu', (event) => event.preventDefault())
    canvas.addEventListener('wheel', (event) => this.onWheel(event), { passive: false })
    canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event))
    canvas.addEventListener('pointermove', (event) => this.onPointerMove(event))
    canvas.addEventListener('pointerup', (event) => this.onPointerUp(event))
    canvas.addEventListener('pointercancel', (event) => this.onPointerUp(event))
    canvas.addEventListener('pointerleave', () => this.callbacks.pointerHover(null))
  }

  localPoint(event) {
    const rectangle = this.canvas.getBoundingClientRect()

    return {
      x: event.clientX - rectangle.left,
      y: event.clientY - rectangle.top,
    }
  }

  hoverCell(point) {
    this.callbacks.pointerHover(this.camera.screenToGrid(point.x, point.y))
  }

  onWheel(event) {
    event.preventDefault()
    const point = this.localPoint(event)
    this.camera.zoomAt(event.deltaY < 0 ? 1.12 : 0.89, point.x, point.y)
    this.hoverCell(point)
    this.callbacks.requestRender()
  }

  onPointerDown(event) {
    this.canvas.setPointerCapture(event.pointerId)
    const point = this.localPoint(event)
    this.pointers.set(event.pointerId, point)

    if (this.pointers.size === 2) {
      this.pointerMode = 'pinch'
      this.lastPinchDistance = this.getPinchDistance()
      return
    }

    const shouldPan =
      event.button === 1 ||
      event.button === 2 ||
      event.shiftKey ||
      this.callbacks.getTool() === 'pan'

    this.pointerMode = shouldPan ? 'pan' : 'draw'
    this.lastPointer = point

    if (this.pointerMode === 'draw') {
      this.gestureActive = true
      this.callbacks.beginEditGesture()
      this.applyTool(point)
    }
  }

  onPointerMove(event) {
    const point = this.localPoint(event)
    this.hoverCell(point)

    if (!this.pointers.has(event.pointerId)) {
      return
    }

    this.pointers.set(event.pointerId, point)

    if (this.pointers.size === 2) {
      const points = [...this.pointers.values()]
      const midpoint = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
      }
      const distance = this.getPinchDistance()

      if (this.lastPinchDistance) {
        this.camera.zoomAt(distance / this.lastPinchDistance, midpoint.x, midpoint.y)
      }

      this.lastPinchDistance = distance
      this.callbacks.requestRender()
      return
    }

    if (!this.lastPointer) {
      this.lastPointer = point
      return
    }

    if (this.pointerMode === 'pan') {
      this.camera.pan(point.x - this.lastPointer.x, point.y - this.lastPointer.y)
      this.callbacks.requestRender()
    } else if (this.pointerMode === 'draw') {
      this.applyTool(point)
    }

    this.lastPointer = point
  }

  onPointerUp(event) {
    this.pointers.delete(event.pointerId)

    if (this.gestureActive && this.pointers.size === 0) {
      this.gestureActive = false
      this.callbacks.endEditGesture()
    }

    if (this.pointers.size < 2) {
      this.lastPinchDistance = null
    }

    if (this.pointers.size === 0) {
      this.pointerMode = null
      this.lastPointer = null
    }
  }

  getPinchDistance() {
    const points = [...this.pointers.values()]

    if (points.length !== 2) {
      return 0
    }

    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
  }

  applyTool(point) {
    const cell = this.camera.screenToGrid(point.x, point.y)
    this.callbacks.editCell(cell.x, cell.y, this.callbacks.getTool())
  }
}
