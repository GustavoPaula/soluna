import type { ReactNode } from 'react'
import { ContextoSessao, useEstadoSessao } from './sessao.logica'

/** Restaura a sessão ao abrir a aplicação e fornece `useSessao()` às telas. Exige `QueryClientProvider` acima. */
export function ProvedorSessao({ children }: { children: ReactNode }) {
  const sessao = useEstadoSessao()
  return <ContextoSessao.Provider value={sessao}>{children}</ContextoSessao.Provider>
}
