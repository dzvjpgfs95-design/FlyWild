import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/FlyWild/',
  plugins: [react()],
  optimizeDeps: {
    include: ['mapbox-gl'],
  },
})
