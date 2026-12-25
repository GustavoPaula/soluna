import type { NomeIcone } from '@/compartilhados/componentes'
import { useSessao } from '@/funcionalidades/autenticacao/sessao.logica'
import { rotulosPermissao, type PerfilUsuario } from '@/funcionalidades/perfil/perfil.api'

export type Atalho = {
  titulo: string
  descricao: string
  caminho: string
  icone: NomeIcone
  somenteAdministrador?: boolean
}

/** Atalhos da página inicial. Novos módulos do Soluna entram aqui e no menu (`itens-navegacao.ts`). */
export const atalhos: readonly Atalho[] = [
  { titulo: 'Meu perfil', descricao: 'Altere seu nome, e-mail e senha.', caminho: '/perfil', icone: 'perfil' },
  { titulo: 'Usuários', descricao: 'Cadastre pessoas e defina quem administra o Soluna.', caminho: '/usuarios', icone: 'usuarios', somenteAdministrador: true },
]

/** Saudação pela hora local: 5h–11h "Bom dia", 12h–17h "Boa tarde", o resto "Boa noite". */
export function saudacao(hora: number) {
  if (hora >= 5 && hora < 12) return 'Bom dia'
  if (hora >= 12 && hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function primeiroNome(nomeCompleto: string) {
  return nomeCompleto.trim().split(/\s+/)[0] ?? ''
}

const formatoData = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** "quinta-feira, 25 de dezembro de 2026" → "Quinta-feira, 25 de dezembro de 2026". */
export function dataPorExtenso(data: Date) {
  const texto = formatoData.format(data)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function useInicio(agora: Date = new Date()) {
  const { usuario, ehAdministrador } = useSessao()
  // A página só abre dentro da RotaProtegida, com o perfil carregado.
  const perfil = usuario as PerfilUsuario
  return {
    titulo: `${saudacao(agora.getHours())}, ${primeiroNome(perfil.nomeCompleto)}`,
    data: dataPorExtenso(agora),
    email: perfil.email,
    rotuloPermissao: rotulosPermissao[perfil.permissao],
    atalhos: atalhos.filter((atalho) => ehAdministrador || !atalho.somenteAdministrador),
  }
}
