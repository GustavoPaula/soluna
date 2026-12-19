import type { NomeIcone } from '@/compartilhados/componentes'

export type ItemNavegacao = {
  rotulo: string
  caminho: string
  icone: NomeIcone
  /** Só ADMIN e SUPER veem o item. A rota tem a mesma exigência (`RotaAdministrador`) e a API é a barreira real. */
  somenteAdministrador?: boolean
}

/** Menu principal do painel, na ordem exibida. */
export const itensNavegacao: readonly ItemNavegacao[] = [
  { rotulo: 'Início', caminho: '/', icone: 'inicio' },
  { rotulo: 'Usuários', caminho: '/usuarios', icone: 'usuarios', somenteAdministrador: true },
]

export function itensVisiveis(itens: readonly ItemNavegacao[], ehAdministrador: boolean) {
  return itens.filter((item) => ehAdministrador || !item.somenteAdministrador)
}
