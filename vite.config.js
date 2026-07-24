import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'

export default defineConfig({
  server: {
    open: true,
  },
  preview: {
    open: true,
  },
  test: {
    exclude: [...configDefaults.exclude, '**/step*-backup/**', '**/.backups/**'],
  },
})
