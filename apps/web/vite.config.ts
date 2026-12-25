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
    // @soluna/modulos é ligado pelo workspace e compilado em CommonJS: sem pré-processar, o navegador recebe
    // `exports.Email = ...` cru em desenvolvimento. Liste aqui cada arquivo do domínio importado pela web
    // (hoje só em src/compartilhados/validacao/regras-dominio.ts). No build, o Rolldown já converte sozinho.
    optimizeDeps: {
      include: [
        '@soluna/modulos/compartilhados/email.ov',
        '@soluna/modulos/usuarios/modelo/nome-completo.ov',
        '@soluna/modulos/usuarios/modelo/senha.ov',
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
