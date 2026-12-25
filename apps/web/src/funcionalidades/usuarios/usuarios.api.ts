import { requisitar } from '@/compartilhados/api/cliente-http'
import type { Permissao } from '@/funcionalidades/perfil/perfil.api'

/** A listagem da API traz só usuários ativos: quem é desativado sai da lista. */
export type UsuarioListado = {
  id: string
  nomeCompleto: string
  email: string
  permissao: Permissao
}

export type PaginaUsuarios = {
  usuarios: UsuarioListado[]
  proximoCursor: string | null
  temProximaPagina: boolean
}

/** Permissões que a aplicação pode atribuir. A ADMIN só existe por migração. */
export type PermissaoAtribuivel = Exclude<Permissao, 'ADMIN'>
export const PERMISSOES_ATRIBUIVEIS: readonly PermissaoAtribuivel[] = ['SUPERVISOR', 'MEMBRO']

export const TAMANHO_PAGINA = 20

export function listarUsuarios(cursor?: string) {
  return requisitar<PaginaUsuarios>('/usuarios', { consulta: { limite: TAMANHO_PAGINA, cursor } })
}

export function cadastrarUsuario(dados: { nomeCompleto: string; email: string; senha: string; permissao: PermissaoAtribuivel }) {
  return requisitar<{ id: string }>('/usuarios', { metodo: 'POST', corpo: dados })
}

export function alterarPermissao(idUsuario: string, novaPermissao: PermissaoAtribuivel) {
  return requisitar<void>(`/usuarios/${encodeURIComponent(idUsuario)}/permissao`, { metodo: 'PATCH', corpo: { novaPermissao } })
}

/** Desativa o usuário e encerra todas as sessões dele. */
export function desativarUsuario(idUsuario: string) {
  return requisitar<void>(`/usuarios/${encodeURIComponent(idUsuario)}`, { metodo: 'DELETE' })
}
