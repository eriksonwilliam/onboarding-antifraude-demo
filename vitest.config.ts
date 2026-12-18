import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      thresholds: {
        global: 100,
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
      all: true,
      include: [
        'domain/**',
        'application/**',
        'infrastructure/**',
      ],
      exclude: [
        'dist/',
        'node_modules/',
      ],
    },
  },
})