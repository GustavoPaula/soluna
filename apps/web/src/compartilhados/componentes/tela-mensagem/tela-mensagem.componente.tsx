import type { ReactNode } from 'react'
import { useTituloDocumento } from '../cabecalho-pagina/cabecalho-pagina.logica'
import { estilosTelaMensagem } from './tela-mensagem.estilos'

type PropsTelaMensagem = {
  /** Código em destaque, como "404" ou "403". */
  codigo?: string
  titulo: string
  descricao: string
  acoes?: ReactNode
  /** Ocupa a tela toda (fora dos layouts) em vez de só a área de conteúdo. */
  telaCheia?: boolean
  /** Anuncia a descrição como erro aos leitores de tela. */
  alertar?: boolean
}

/** Tela de aviso: página não encontrada, acesso negado, servidor indisponível. */
export function TelaMensagem({ codigo, titulo, descricao, acoes, telaCheia = false, alertar = false }: PropsTelaMensagem) {
  useTituloDocumento(titulo)
  const s = estilosTelaMensagem({ telaCheia })
  return (
    <section className={s.base()}>
      {codigo && <p aria-hidden="true" className={s.codigo()}>{codigo}</p>}
      <h1 className={s.titulo()}>{titulo}</h1>
      <p role={alertar ? 'alert' : undefined} className={s.descricao()}>{descricao}</p>
      {acoes && <div className={s.acoes()}>{acoes}</div>}
    </section>
  )
}
