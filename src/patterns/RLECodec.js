import { cropPattern } from './PatternLibrary.js'

export class RLECodec {
  decode(text, metadata = {}) {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
    const headerIndex = lines.findIndex((line) => /^x\s*=/.test(line))

    if (headerIndex < 0) throw new Error('Missing RLE header.')

    const header = lines[headerIndex]
    const width = Number(header.match(/x\s*=\s*(\d+)/)?.[1])
    const height = Number(header.match(/y\s*=\s*(\d+)/)?.[1])

    if (!width || !height) throw new Error('Invalid RLE dimensions.')

    const body = lines.slice(headerIndex + 1).join('')
    const cells = []
    let x = 0
    let y = 0
    let count = ''

    for (const token of body) {
      if (/\d/.test(token)) {
        count += token
        continue
      }

      const amount = count ? Number(count) : 1
      count = ''

      if (token === 'b') x += amount
      else if (token === 'o') {
        for (let index = 0; index < amount; index += 1) cells.push([x + index, y])
        x += amount
      } else if (token === '$') {
        y += amount
        x = 0
      } else if (token === '!') break
    }

    return cropPattern({
      id: metadata.id || `rle-${Date.now()}`,
      version: 1,
      builtIn: false,
      name: metadata.name || 'Imported RLE',
      description: metadata.description || 'Imported from RLE.',
      category: 'custom',
      width,
      height,
      cells,
      tags: ['rle import'],
    })
  }

  encode(pattern) {
    const alive = new Set(pattern.cells.map(([x, y]) => `${x}:${y}`))
    const rows = []

    for (let y = 0; y < pattern.height; y += 1) {
      let row = ''
      let runToken = null
      let runLength = 0

      const flush = () => {
        if (!runToken) return
        row += `${runLength > 1 ? runLength : ''}${runToken}`
      }

      for (let x = 0; x < pattern.width; x += 1) {
        const token = alive.has(`${x}:${y}`) ? 'o' : 'b'
        if (token === runToken) runLength += 1
        else {
          flush()
          runToken = token
          runLength = 1
        }
      }
      flush()
      row = row.replace(/b+$/, '')
      rows.push(row)
    }

    return `#N ${pattern.name}\n#C ${pattern.description || ''}\nx = ${pattern.width}, y = ${pattern.height}, rule = B3/S23\n${rows.join('$')}!`
  }
}
