import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { limparTokenAcesso } from '@/compartilhados/api/cliente-http'
import { servidorApi } from '@/test/suporte/servidor-api'

beforeAll(() => servidorApi.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  servidorApi.resetHandlers()
  // O token de acesso vive no módulo do cliente HTTP: cada teste começa sem sessão.
  limparTokenAcesso()
})
afterAll(() => servidorApi.close())
