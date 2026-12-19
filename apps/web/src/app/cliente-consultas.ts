import { QueryClient } from '@tanstack/react-query'
import { ErroApi, SEM_CONEXAO } from '@/compartilhados/api/erro-api'

/** Repetir só falhas passageiras (sem conexão, erro 5xx); um 4xx daria o mesmo resultado de novo. */
function deveRepetir(falhas: number, erro: Error) {
  const passageira = !(erro instanceof ErroApi) || erro.codigo === SEM_CONEXAO || erro.status >= 500
  return passageira && falhas < 2
}

export function criarClienteConsultas() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: deveRepetir },
      mutations: { retry: false },
    },
  })
}
