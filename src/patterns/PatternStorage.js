import { validatePattern } from './PatternLibrary.js'

const STORAGE_KEY = 'conway-sandbox.custom-patterns.v1'

export class PatternStorage {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)

      if (!raw) {
        return []
      }

      const parsed = JSON.parse(raw)

      if (!Array.isArray(parsed)) {
        return []
      }

      return parsed.filter(validatePattern)
    } catch {
      return []
    }
  }

  save(patterns) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patterns))
  }

  upsert(pattern) {
    const patterns = this.load()
    const index = patterns.findIndex((item) => item.id === pattern.id)

    if (index >= 0) {
      patterns[index] = pattern
    } else {
      patterns.push(pattern)
    }

    this.save(patterns)
    return patterns
  }

  remove(id) {
    const patterns = this.load().filter((pattern) => pattern.id !== id)
    this.save(patterns)
    return patterns
  }
}
