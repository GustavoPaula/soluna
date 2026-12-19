import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { estilosModal } from './modal.estilos'
import { useModal } from './modal.logica'

type PropsModal = {
  aberto: boolean
  aoFechar: () => void
  titulo: string
  descricao?: string
  /** Botões de ação, alinhados à direita. */
  rodape?: ReactNode
  tamanho?: 'sm' | 'md' | 'lg'
  children?: ReactNode
}

export function Modal({ aberto, aoFechar, titulo, descricao, rodape, tamanho = 'md', children }: PropsModal) {
  const { refPainel, idTitulo, idDescricao, aoPressionarFundo } = useModal(aberto, aoFechar)
  if (!aberto) return null
  const s = estilosModal({ tamanho })
  return createPortal(
    <div className={s.fundo()} onMouseDown={aoPressionarFundo}>
      <div ref={refPainel} role="dialog" aria-modal="true" aria-labelledby={idTitulo} aria-describedby={descricao ? idDescricao : undefined} tabIndex={-1} className={s.painel()}>
        <div className={s.cabecalho()}>
          <div>
            <h2 id={idTitulo} className={s.titulo()}>{titulo}</h2>
            {descricao && <p id={idDescricao} className={s.descricao()}>{descricao}</p>}
          </div>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className={s.fechar()}>×</button>
        </div>
        {children && <div className={s.corpo()}>{children}</div>}
        {rodape && <div className={s.rodape()}>{rodape}</div>}
      </div>
    </div>,
    document.body,
  )
}
