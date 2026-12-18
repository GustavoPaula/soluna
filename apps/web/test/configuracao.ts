import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { servidorApi } from '@/test/suporte/servidor-api'

beforeAll(() => servidorApi.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  servidorApi.resetHandlers()
})
afterAll(() => servidorApi.close())
