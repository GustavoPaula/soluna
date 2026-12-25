import type { NomeIcone } from '@/compartilhados/componentes'

export type ItemNavegacao = {
  rotulo: string
  caminho: string
  icone: NomeIcone
  /** Só SUPERVISOR e ADMIN veem o item. A rota tem a mesma exigência (`RotaSupervisor`) e a API é a barreira real. */
  somenteSupervisor?: boolean
}

/** Menu principal do painel, na ordem exibida. */
export const itensNavegacao: readonly ItemNavegacao[] = [
  { rotulo: 'Início', caminho: '/', icone: 'inicio' },
  { rotulo: 'Usuários', caminho: '/usuarios', icone: 'usuarios', somenteSupervisor: true },
]

export function itensVisiveis(itens: readonly ItemNavegacao[], ehSupervisor: boolean) {
  return itens.filter((item) => ehSupervisor || !item.somenteSupervisor)
}
