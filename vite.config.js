import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // three + r3f + drei are large by nature; they live in their own cached vendor chunk
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/(three|@react-three)\//.test(id)) return 'vendor-three'
          return undefined
        },
      },
    },
  },
})
