import { describe, expect, it } from 'vitest'
import { StorageManager } from '../src/storage/StorageManager.js'

class MemoryStorage {
  constructor() {
    this.values = new Map()
  }

  get length() {
    return this.values.size
  }

  key(index) {
    return [...this.values.keys()][index] ?? null
  }

  getItem(key) {
    return this.values.get(key) ?? null
  }

  setItem(key, value) {
    this.values.set(key, String(value))
  }

  removeItem(key) {
    this.values.delete(key)
  }
}

describe('StorageManager', () => {
  it('round-trips, updates, and removes items', () => {
    const storage = new StorageManager(new MemoryStorage())
    storage.upsert('setups', { id: 'one', title: 'First' })
    storage.upsert('setups', { id: 'one', title: 'Updated' })
    expect(storage.load('setups')).toEqual([{ id: 'one', title: 'Updated' }])
    storage.remove('setups', 'one')
    expect(storage.load('setups')).toEqual([])
  })

  it('reports usage and clears application keys', () => {
    const memory = new MemoryStorage()
    const storage = new StorageManager(memory)
    storage.save('setups', [{ id: 'one' }])
    expect(storage.usage().bytes).toBeGreaterThan(0)
    storage.clearAll()
    expect(storage.load('setups')).toEqual([])
  })
})
