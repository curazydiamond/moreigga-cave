import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = command === 'build' || mode === 'production' ? env.VITE_BASE_PATH || '/moreigga-cave/' : '/'

  return {
    base,
    plugins: [react(), tailwindcss()],
  }
})
