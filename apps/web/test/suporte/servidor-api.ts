import { setupServer } from 'msw/node'

/** Servidor da API simulado com MSW. Cada teste registra as respostas de que precisa com `servidorApi.use(...)`. */
export const servidorApi = setupServer()
