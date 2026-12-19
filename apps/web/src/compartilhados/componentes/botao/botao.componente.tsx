import type { ComponentProps } from 'react'
import { Carregando } from '@/compartilhados/componentes/carregando/carregando.componente'
import { estilosBotao, type VariantesBotao } from './botao.estilos'

type PropsBotao = ComponentProps<'button'> & VariantesBotao & {
  /** Desabilita o botão e mostra o indicador; `aria-busy` avisa leitores de tela. */
  carregando?: boolean
}

export function Botao({ variante, tamanho, larguraTotal, carregando = false, disabled, className, type = 'button', children, ...props }: PropsBotao) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={estilosBotao({ variante, tamanho, larguraTotal, className })}
      {...props}
    >
      {carregando && <Carregando rotulo={null} tamanho="sm" />}
      {children}
    </button>
  )
}
