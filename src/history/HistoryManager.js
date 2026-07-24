export class HistoryManager {
  constructor(limit = 250) {
    this.setLimit(limit)
    this.editUndo = []
    this.editRedo = []
    this.timeline = []
    this.timelineIndex = -1
  }

  setLimit(limit) {
    const parsed = Number(limit)

    if (!Number.isInteger(parsed) || parsed < 10 || parsed > 5000) {
      throw new RangeError('History limit must be an integer from 10 to 5000')
    }

    this.limit = parsed
    this.trim()
  }

  trim() {
    if (this.editUndo) {
      this.editUndo = this.editUndo.slice(-this.limit)
      this.editRedo = this.editRedo.slice(-this.limit)
    }

    if (this.timeline?.length > this.limit + 1) {
      const removed = this.timeline.length - (this.limit + 1)
      this.timeline.splice(0, removed)
      this.timelineIndex = Math.max(0, this.timelineIndex - removed)
    }
  }

  clearAll(initialSnapshot = null) {
    this.editUndo = []
    this.editRedo = []
    this.timeline = initialSnapshot ? [initialSnapshot] : []
    this.timelineIndex = initialSnapshot ? 0 : -1
  }

  recordEdit(beforeSnapshot, afterSnapshot) {
    if (beforeSnapshot.grid.equals(afterSnapshot.grid)) {
      return false
    }

    this.editUndo.push(beforeSnapshot)
    this.editRedo = []
    this.trim()
    this.resetTimeline(afterSnapshot)
    return true
  }

  undoEdit(currentSnapshot) {
    const previous = this.editUndo.pop()

    if (!previous) {
      return null
    }

    this.editRedo.push(currentSnapshot)
    this.resetTimeline(previous)
    return previous
  }

  redoEdit(currentSnapshot) {
    const next = this.editRedo.pop()

    if (!next) {
      return null
    }

    this.editUndo.push(currentSnapshot)
    this.resetTimeline(next)
    return next
  }

  canUndo() {
    return this.editUndo.length > 0
  }

  canRedo() {
    return this.editRedo.length > 0
  }

  resetTimeline(snapshot) {
    this.timeline = [snapshot]
    this.timelineIndex = 0
  }

  pushGeneration(snapshot) {
    if (this.timelineIndex < this.timeline.length - 1) {
      this.timeline.splice(this.timelineIndex + 1)
    }

    this.timeline.push(snapshot)
    this.timelineIndex = this.timeline.length - 1
    this.trim()
  }

  stepBackward() {
    if (this.timelineIndex <= 0) {
      return null
    }

    this.timelineIndex -= 1
    return this.timeline[this.timelineIndex]
  }

  stepForward() {
    if (this.timelineIndex >= this.timeline.length - 1) {
      return null
    }

    this.timelineIndex += 1
    return this.timeline[this.timelineIndex]
  }

  seek(index) {
    const nextIndex = Number(index)

    if (!Number.isInteger(nextIndex) || nextIndex < 0 || nextIndex >= this.timeline.length) {
      return null
    }

    this.timelineIndex = nextIndex
    return this.timeline[this.timelineIndex]
  }

  get length() {
    return this.timeline.length
  }
}
