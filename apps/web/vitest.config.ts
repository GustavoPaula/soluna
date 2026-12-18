import { defineConfig, mergeConfig } from 'vitest/config'
import configuracaoVite from './vite.config.ts'

export default defineConfig((ambiente) =>
  mergeConfig(configuracaoVite(ambiente), {
    test: {
      environment: 'jsdom',
      setupFiles: ['./test/configuracao.ts'],
      include: ['test/**/*.test.{ts,tsx}'],
    },
  }),
)
