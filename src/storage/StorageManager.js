const PREFIX = 'conway-sandbox.v1'

export class StorageManager {
  constructor(storage = window.localStorage) {
    this.storage = storage
  }

  key(type) {
    return `${PREFIX}.${type}`
  }

  load(type) {
    try {
      const value = JSON.parse(this.storage.getItem(this.key(type)) || '[]')
      return Array.isArray(value) ? value : []
    } catch {
      return []
    }
  }

  save(type, items) {
    try {
      this.storage.setItem(this.key(type), JSON.stringify(items))
    } catch (error) {
      throw new Error(`Could not save ${type}: ${error.message}`, { cause: error })
    }
  }

  upsert(type, item) {
    const items = this.load(type)
    const index = items.findIndex((entry) => entry.id === item.id)
    index >= 0 ? (items[index] = item) : items.unshift(item)
    this.save(type, items)
    return items
  }

  remove(type, id) {
    const items = this.load(type).filter((entry) => entry.id !== id)
    this.save(type, items)
    return items
  }

  clearType(type) {
    this.storage.removeItem(this.key(type))
  }

  clearAll() {
    const keys = []

    for (let index = 0; index < this.storage.length; index += 1) {
      const key = this.storage.key(index)
      if (key?.startsWith(PREFIX)) {
        keys.push(key)
      }
    }

    for (const key of keys) {
      this.storage.removeItem(key)
    }
  }

  usage() {
    let bytes = 0
    let entries = 0

    for (let index = 0; index < this.storage.length; index += 1) {
      const key = this.storage.key(index)

      if (!key?.startsWith(PREFIX)) {
        continue
      }

      const value = this.storage.getItem(key) || ''
      bytes += new Blob([key, value]).size
      entries += 1
    }

    return { bytes, entries }
  }
}
