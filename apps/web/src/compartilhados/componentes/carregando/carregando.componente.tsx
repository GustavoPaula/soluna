import { estilosCarregando } from './carregando.estilos'

type PropsCarregando = {
  /** Texto lido por leitores de tela. `null` esconde o indicador deles (quando outro elemento já anuncia a espera). */
  rotulo?: string | null
  rotuloVisivel?: boolean
  tamanho?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Carregando({ rotulo = 'Carregando...', rotuloVisivel = false, tamanho = 'md', className }: PropsCarregando) {
  const s = estilosCarregando({ tamanho, rotuloVisivel })
  if (rotulo === null) return <span aria-hidden="true" className={s.indicador({ className })} />
  return (
    <span role="status" className={s.base({ className })}>
      <span aria-hidden="true" className={s.indicador()} />
      <span className={s.rotulo()}>{rotulo}</span>
    </span>
  )
}
