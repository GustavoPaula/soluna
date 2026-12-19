import type { ReactNode } from 'react'
import { estilosCampo } from './campo.estilos'

type PropsMolduraCampo = {
  idCampo: string
  idErro: string
  idAjuda: string
  rotulo: string
  erro?: string | undefined
  ajuda?: string | undefined
  className?: string | undefined
  children: ReactNode
}

/** Uso interno de Campo, CampoSenha e Selecao. */
export function MolduraCampo({ idCampo, idErro, idAjuda, rotulo, erro, ajuda, className, children }: PropsMolduraCampo) {
  const s = estilosCampo()
  return (
    <div className={s.base({ className })}>
      <label htmlFor={idCampo} className={s.rotulo()}>{rotulo}</label>
      {children}
      {ajuda && <p id={idAjuda} className={s.ajuda()}>{ajuda}</p>}
      {erro && <p id={idErro} className={s.erro()}>{erro}</p>}
    </div>
  )
}
