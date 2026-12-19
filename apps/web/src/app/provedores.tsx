import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ProvedorNotificacoes } from '@/compartilhados/componentes'
import { ProvedorSessao } from '@/funcionalidades/autenticacao/sessao.componente'

type PropsProvedores = {
  clienteConsultas: QueryClient
  children: ReactNode
}

/** Contextos da aplicação: consultas à API, notificações e sessão. O roteador fica por fora (BrowserRouter ou, nos testes, MemoryRouter). */
export function Provedores({ clienteConsultas, children }: PropsProvedores) {
  return (
    <QueryClientProvider client={clienteConsultas}>
      <ProvedorNotificacoes>
        <ProvedorSessao>{children}</ProvedorSessao>
      </ProvedorNotificacoes>
    </QueryClientProvider>
  )
}
