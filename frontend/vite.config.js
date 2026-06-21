import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true
  },
  build: {
    chunkSizeWarningLimit: 800, // Slightly increase size warning limit
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Split vendor libraries into separate chunks to optimize caching and reduce main bundle size
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3') || id.includes('react-resize-detector')) {
              return 'recharts';
            }
            if (id.includes('lucide-react')) {
              return 'lucide-icons';
            }
            return 'vendor'; // All other packages
          }
        }
      }
    }
  }
})
