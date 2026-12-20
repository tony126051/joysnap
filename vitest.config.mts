import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': resolve(import.meta.dirname, 'src') }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: [
        'src/lib/**/*.ts',
        'src/features/adjustments/render.ts',
        'src/features/adjustments/types.ts',
        'src/features/adjustments/comic.ts',
        'src/features/adjustments/lineArt.ts',
        'src/features/background/render.ts',
        'src/features/cutout/mask.ts',
        'src/features/editor/transform.ts',
        'src/features/export/exportImage.ts',
        'src/features/import/imageFile.ts'
      ],
      reporter: ['text', 'html'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80
      }
    }
  }
})
