import type { ReactNode } from 'react'
import { estilosCabecalhoPagina } from './cabecalho-pagina.estilos'
import { useTituloDocumento } from './cabecalho-pagina.logica'

type PropsCabecalhoPagina = {
  titulo: string
  descricao?: string
  /** Botões da página (ex.: "Novo usuário"), à direita do título. */
  acoes?: ReactNode
  /** Título da aba, quando deve ser diferente do `titulo` (ex.: "Início" para a saudação). */
  tituloDocumento?: string
}

/** Título principal (`h1`) de uma página do painel; também define o título da aba. */
export function CabecalhoPagina({ titulo, descricao, acoes, tituloDocumento }: PropsCabecalhoPagina) {
  useTituloDocumento(tituloDocumento ?? titulo)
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
