import { QueryClient } from '@tanstack/react-query'
import { render, renderHook } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { Provedores } from '@/app/provedores'

/** Cliente de consultas sem repetições, para cada teste ver a primeira falha. */
export function criarClienteConsultasTeste() {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
}

function envoltorio(rota: string) {
  const clienteConsultas = criarClienteConsultasTeste()
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[rota]}>
      <Provedores clienteConsultas={clienteConsultas}>{children}</Provedores>
    </MemoryRouter>
  )
}

/** Renderiza com roteador, consultas, notificações e sessão, como na aplicação. */
export function renderizarComProvedores(ui: ReactElement, { rota = '/' }: { rota?: string } = {}) {
  return render(ui, { wrapper: envoltorio(rota) })
}

export function renderizarHookComProvedores<T>(hook: () => T, { rota = '/' }: { rota?: string } = {}) {
  return renderHook(hook, { wrapper: envoltorio(rota) })
}
