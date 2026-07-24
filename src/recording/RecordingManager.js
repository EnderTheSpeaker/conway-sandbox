export class RecordingManager {
  constructor() {
    this.active = false
    this.frames = []
  }

  start(initialFrame) {
    this.active = true
    this.frames = [initialFrame]
  }

  capture(frame) {
    if (this.active) this.frames.push(frame)
  }

  stop(metadata) {
    if (!this.active) return null
    this.active = false

    return {
      id: `recording-${Date.now()}`,
      type: 'conway-recording',
      version: 1,
      title: metadata.title || 'Untitled Recording',
      createdAt: new Date().toISOString(),
      board: metadata.board,
      wraparound: Boolean(metadata.wraparound),
      tickRate: Number(metadata.tickRate) || 5,
      frames: this.frames,
    }
  }
}
