import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // Relative asset paths so the build works on any host or sub-path.
  base: './',
  test: { environment: 'node' },
})
