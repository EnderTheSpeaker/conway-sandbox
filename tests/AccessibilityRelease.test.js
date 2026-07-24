import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const shell = readFileSync(new URL('../src/app/createAppShell.js', import.meta.url), 'utf8')
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

describe('release accessibility checks', () => {
  it('keeps an accessible canvas and labeled navigation', () => {
    expect(shell).toContain('aria-label="Game board"')
    expect(shell).toContain('aria-label="Conway Game of Life board"')
    expect(shell).toContain('aria-label="Mobile controls"')
  })

  it('declares document language and viewport support', () => {
    expect(index).toMatch(/<html[^>]+lang=/)
    expect(index).toContain('name="viewport"')
  })

  it('provides visible focus styling', () => {
    const css = readFileSync(new URL('../src/styles/main.css', import.meta.url), 'utf8')
    expect(css).toContain(':focus-visible')
  })
})
