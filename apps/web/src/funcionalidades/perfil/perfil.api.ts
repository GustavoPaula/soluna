import { requisitar } from '@/compartilhados/api/cliente-http'

export type Permissao = 'SUPER' | 'ADMIN' | 'MEMBRO'

export type PerfilUsuario = {
  id: string
  nomeCompleto: string
  email: string
  permissao: Permissao
}

export function buscarPerfil() {
  return requisitar<PerfilUsuario>('/usuarios/perfil')
}
