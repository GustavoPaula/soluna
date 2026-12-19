import type { ReactNode } from 'react'
import { estilosCartao } from './cartao.estilos'

type PropsCartao = {
  titulo?: string
  /** Botões ou links à direita do título. */
  acoes?: ReactNode
  variante?: 'padrao' | 'institucional'
  children: ReactNode
  className?: string
}

export function Cartao({ titulo, acoes, variante = 'padrao', children, className }: PropsCartao) {
  const s = estilosCartao({ variante })
  return (
    <section className={s.base({ className })}>
      {(titulo || acoes) && (
        <header className={s.cabecalho()}>
          {titulo && <h2 className={s.titulo()}>{titulo}</h2>}
          {acoes}
        </header>
      )}
      <div className={s.corpo()}>{children}</div>
    </section>
  )
}
