import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    resolve: {
        alias: [
            { find: '@/test', replacement: fileURLToPath(new URL('./test', import.meta.url)) },
            { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) }
        ]
    },
    test: {
        environment: 'node',
        server: {
            deps: {
                // O domínio e o cliente Prisma compilados (CommonJS) carregam os próprios arquivos com require. Se o Vite
                // processasse os imports diretos, haveria duas cópias de cada classe e instanceof falharia (só nos testes).
                external: [/[\\/]modulos[\\/]dist[\\/]/, /[\\/]apps[\\/]bd[\\/]dist[\\/]/]
            }
        },
        include: ['test/**/*.test.ts']
    }
})
