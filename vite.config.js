import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/analyze_study': 'http://localhost:5000',
      '/analyze': 'http://localhost:5000',
      '/metadata': 'http://localhost:5000',
      '/submit_study': 'http://localhost:5000',
      '/parallel_lines': 'http://localhost:5000',
    }
  }
})
