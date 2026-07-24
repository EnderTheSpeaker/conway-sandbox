import { describe, expect, it } from 'vitest'
import { PROJECT_INFO } from '../src/utils/projectInfo.js'

describe('project information', () => {
  it('defines Step 7B', () => {
    expect(PROJECT_INFO.name).toBe('Conway Sandbox')
    expect(PROJECT_INFO.version).toBe('0.8.0')
    expect(PROJECT_INFO.stage).toBe('Progressive Web App')
  })

  it('is frozen', () => {
    expect(Object.isFrozen(PROJECT_INFO)).toBe(true)
  })
})
