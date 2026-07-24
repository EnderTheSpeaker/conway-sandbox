/* global console, process */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const roots = ['src', 'tests']
const forbidden = ['ÃƒÆ’Ã†â€™', 'ÃƒÆ’Ã‚Â¢', 'ÃƒÂ¢Ã¢â€šÂ¬', 'Ã¯Â¿Â½']
const failures = []

function walk(path) {
  for (const entry of readdirSync(path)) {
    const fullPath = join(path, entry)
    if (statSync(fullPath).isDirectory()) walk(fullPath)
    else if (/\.(js|css|html)$/.test(entry)) {
      const text = readFileSync(fullPath, 'utf8')
      for (const token of forbidden) {
        if (text.includes(token))
          failures.push(`${fullPath}: contains malformed text token ${token}`)
      }
    }
  }
}

for (const root of roots) walk(root)

if (failures.length > 0) {
  console.error(failures.join('\n'))
  process.exit(1)
}

console.log('Release checks passed.')
