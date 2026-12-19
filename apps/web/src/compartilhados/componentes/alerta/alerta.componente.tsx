import type { ReactNode } from 'react'
import { estilosAlerta } from './alerta.estilos'

export type TipoAlerta = 'sucesso' | 'alerta' | 'perigo' | 'informacao'

type PropsAlerta = {
  tipo?: TipoAlerta
  titulo?: string
  children: ReactNode
  className?: string
}

/** Erros e avisos interrompem o leitor de tela (`role="alert"`); sucesso e informação esperam a vez (`role="status"`). */
export function Alerta({ tipo = 'informacao', titulo, children, className }: PropsAlerta) {
  const s = estilosAlerta({ tipo })
  const papel = tipo === 'perigo' || tipo === 'alerta' ? 'alert' : 'status'
  return (
    <div role={papel} className={s.base({ className })}>
      {titulo && <p className={s.titulo()}>{titulo}</p>}
      <div>{children}</div>
    </div>
  )
}
