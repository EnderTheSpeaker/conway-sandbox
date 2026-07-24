import { describe, expect, it } from 'vitest'
import { RecordingManager } from '../src/recording/RecordingManager.js'

describe('RecordingManager', () => {
  it('captures frames', () => {
    const manager = new RecordingManager()
    manager.start({ generation: 0, cells: [] })
    manager.capture({ generation: 1, cells: [[1, 1]] })
    const result = manager.stop({
      title: 'Test',
      board: { width: 5, height: 5 },
      wraparound: false,
      tickRate: 5,
    })
    expect(result.type).toBe('conway-recording')
    expect(result.frames).toHaveLength(2)
  })
})
