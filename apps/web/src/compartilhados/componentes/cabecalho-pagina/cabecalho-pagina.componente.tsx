import type { ReactNode } from 'react'
import { estilosCabecalhoPagina } from './cabecalho-pagina.estilos'
import { useTituloDocumento } from './cabecalho-pagina.logica'

type PropsCabecalhoPagina = {
  titulo: string
  descricao?: string
  /** Botões da página (ex.: "Novo usuário"), à direita do título. */
  acoes?: ReactNode
}

/** Título principal (`h1`) de uma página do painel; também define o título da aba. */
export function CabecalhoPagina({ titulo, descricao, acoes }: PropsCabecalhoPagina) {
  useTituloDocumento(titulo)
  const s = estilosCabecalhoPagina()
  return (
    <div className={s.base()}>
      <div>
        <h1 className={s.titulo()}>{titulo}</h1>
        {descricao && <p className={s.descricao()}>{descricao}</p>}
      </div>
      {acoes && <div className={s.acoes()}>{acoes}</div>}
    </div>
  )
}
