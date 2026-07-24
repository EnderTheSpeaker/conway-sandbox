import { describe, expect, it, vi } from 'vitest'
import { InputManager } from '../src/input/InputManager.js'

class FakeCanvas {
  constructor() {
    this.listeners = new Map()
  }

  addEventListener(type, callback) {
    this.listeners.set(type, callback)
  }

  getBoundingClientRect() {
    return { left: 0, top: 0 }
  }

  setPointerCapture() {}
}

function pointer(overrides = {}) {
  return {
    pointerId: 1,
    clientX: 20,
    clientY: 20,
    button: 0,
    shiftKey: false,
    ...overrides,
  }
}

describe('InputManager pointer interactions', () => {
  it('supports mobile-style draw gestures', () => {
    const canvas = new FakeCanvas()
    const callbacks = {
      getTool: () => 'paint',
      editCell: vi.fn(),
      beginEditGesture: vi.fn(),
      endEditGesture: vi.fn(),
      pointerHover: vi.fn(),
      requestRender: vi.fn(),
    }
    const camera = {
      screenToGrid: (x, y) => ({ x: Math.floor(x / 10), y: Math.floor(y / 10) }),
      zoomAt: vi.fn(),
      pan: vi.fn(),
    }

    const manager = new InputManager(canvas, camera, callbacks)
    manager.onPointerDown(pointer())
    manager.onPointerMove(pointer({ clientX: 30, clientY: 20 }))
    manager.onPointerUp(pointer({ clientX: 30, clientY: 20 }))

    expect(callbacks.beginEditGesture).toHaveBeenCalledOnce()
    expect(callbacks.editCell).toHaveBeenCalled()
    expect(callbacks.endEditGesture).toHaveBeenCalledOnce()
  })

  it('switches to pinch mode with two pointers', () => {
    const canvas = new FakeCanvas()
    const callbacks = {
      getTool: () => 'paint',
      editCell: vi.fn(),
      beginEditGesture: vi.fn(),
      endEditGesture: vi.fn(),
      pointerHover: vi.fn(),
      requestRender: vi.fn(),
    }
    const camera = {
      screenToGrid: () => ({ x: 0, y: 0 }),
      zoomAt: vi.fn(),
      pan: vi.fn(),
    }

    const manager = new InputManager(canvas, camera, callbacks)
    manager.onPointerDown(pointer({ pointerId: 1, clientX: 10 }))
    manager.onPointerDown(pointer({ pointerId: 2, clientX: 40 }))
    manager.onPointerMove(pointer({ pointerId: 2, clientX: 50 }))

    expect(manager.pointerMode).toBe('pinch')
    expect(camera.zoomAt).toHaveBeenCalled()
  })
})
