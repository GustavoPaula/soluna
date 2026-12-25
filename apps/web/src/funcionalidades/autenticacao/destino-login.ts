import type { Location } from 'react-router-dom'

/** Estado que a `RotaProtegida` passa ao login: a página que a pessoa tentou abrir. */
export type EstadoRotaLogin = { de?: Pick<Location, 'pathname' | 'search' | 'hash'> }

/**
 * Para onde ir depois de entrar: a página pedida antes do login ou o início.
 * O destino vem do estado da navegação (nunca da URL), então não aponta para outro site;
 * ainda assim só aceita caminhos internos e nunca volta ao próprio login.
 */
export function destinoAposLogin(estado: unknown): string {
  const de = (estado as EstadoRotaLogin | null)?.de
  if (!de || typeof de.pathname !== 'string') return '/'
  const caminho = de.pathname
  if (!caminho.startsWith('/') || caminho.startsWith('//') || caminho === '/login') return '/'
  return `${caminho}${de.search ?? ''}${de.hash ?? ''}`
}
