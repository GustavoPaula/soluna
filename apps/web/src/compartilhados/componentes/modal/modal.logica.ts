import { useEffect, useId, useRef, type MouseEvent } from 'react'

const SELETOR_FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Comportamento do modal: foco no elemento com `data-foco-inicial` (ou no primeiro focável) ao abrir, Tab preso dentro do painel, Esc e clique no fundo fecham,
 * rolagem da página travada e foco devolvido a quem abriu.
 */
export function useModal(aberto: boolean, aoFechar: () => void) {
  const refPainel = useRef<HTMLDivElement>(null)
  const refAoFechar = useRef(aoFechar)
  const idTitulo = useId()
  const idDescricao = useId()

  useEffect(() => {
    refAoFechar.current = aoFechar
  })

  useEffect(() => {
    if (!aberto) return
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focaveis = () => [...(refPainel.current?.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS) ?? [])]
    const inicial = refPainel.current?.querySelector<HTMLElement>('[data-foco-inicial]')
    ;(inicial ?? focaveis()[0] ?? refPainel.current)?.focus()

    const rolagem = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        refAoFechar.current()
        return
      }
      if (evento.key !== 'Tab') return
      const lista = focaveis()
      const primeiro = lista[0]
      const ultimo = lista[lista.length - 1]
      if (!primeiro || !ultimo) {
        evento.preventDefault()
        return
      }
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primeiro.focus()
      }
    }

    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = rolagem
      anterior?.focus()
    }
  }, [aberto])

  /** Fecha só quando o clique começa no próprio fundo, não ao arrastar uma seleção de dentro do painel. */
  function aoPressionarFundo(evento: MouseEvent<HTMLDivElement>) {
    if (evento.target === evento.currentTarget) aoFechar()
  }

  return { refPainel, idTitulo, idDescricao, aoPressionarFundo }
}
