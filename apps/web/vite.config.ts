import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const raizMonorepo = fileURLToPath(new URL('../..', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, raizMonorepo, '')
  return {
    plugins: [react()],
    resolve: {
      alias: [
        { find: '@/test', replacement: fileURLToPath(new URL('./test', import.meta.url)) },
        { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      ],
    },
    server: {
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${env.PORTA || '3333'}`,
          rewrite: (caminho) => caminho.replace(/^\/api/, ''),
        },
      },
    },
  }
})
