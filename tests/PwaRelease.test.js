import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('Progressive Web App release files', () => {
  it('provides a valid installable manifest', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'),
    )

    expect(manifest.name).toBe('Conway Sandbox')
    expect(manifest.display).toBe('standalone')
    expect(manifest.start_url).toBe('./')
    expect(manifest.icons.some((icon) => icon.sizes === '192x192')).toBe(true)
    expect(manifest.icons.some((icon) => icon.sizes === '512x512')).toBe(true)
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true)
  })

  it('includes service worker and offline fallback files', () => {
    expect(existsSync(new URL('../public/sw.js', import.meta.url))).toBe(true)
    expect(existsSync(new URL('../public/offline.html', import.meta.url))).toBe(true)
  })

  it('links install metadata from index.html', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    expect(html).toContain('rel="manifest"')
    expect(html).toContain('apple-touch-icon')
    expect(html).toContain('theme-color')
  })
})
