import { requisitar } from '@/compartilhados/api/cliente-http'

export type Permissao = 'ADMIN' | 'SUPERVISOR' | 'MEMBRO'

export const rotulosPermissao: Record<Permissao, string> = {
  ADMIN: 'Administrador',
  SUPERVISOR: 'Supervisor',
  MEMBRO: 'Membro',
}

export type PerfilUsuario = {
  id: string
  nomeCompleto: string
  email: string
  permissao: Permissao
}

export function buscarPerfil() {
  return requisitar<PerfilUsuario>('/usuarios/perfil')
}

export function alterarNome(novoNomeCompleto: string) {
  return requisitar<void>('/usuarios/perfil/nome', { metodo: 'PATCH', corpo: { novoNomeCompleto } })
}

export function alterarEmail(dados: { novoEmail: string; senhaAtual: string }) {
  return requisitar<void>('/usuarios/perfil/email', { metodo: 'PATCH', corpo: dados })
}

/** As outras sessões do usuário são encerradas pelo servidor; a atual continua. */
export function alterarSenha(dados: { senhaAtual: string; novaSenha: string }) {
  return requisitar<void>('/usuarios/perfil/senha', { metodo: 'PATCH', corpo: dados })
}
