import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

/**
 * Menu de ações (padrão WAI-ARIA "menu button"): abre com foco no primeiro item, setas, Home e End navegam,
 * Esc fecha e devolve o foco ao botão, Tab ou clique fora fecham.
 */
export function useMenuSuspenso() {
  const [aberto, setAberto] = useState(false)
  const refBotao = useRef<HTMLButtonElement>(null)
  const refMenu = useRef<HTMLDivElement>(null)
  const idMenu = useId()

  const itens = () => [...(refMenu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]

  useEffect(() => {
    if (!aberto) return
    itens()[0]?.focus()
    function aoClicarFora(evento: MouseEvent) {
      const alvo = evento.target as Node
      if (!refMenu.current?.contains(alvo) && !refBotao.current?.contains(alvo)) setAberto(false)
    }
    document.addEventListener('mousedown', aoClicarFora)
    return () => document.removeEventListener('mousedown', aoClicarFora)
  }, [aberto])

  function fechar() {
    setAberto(false)
    refBotao.current?.focus()
  }

  function aoTeclarMenu(evento: KeyboardEvent<HTMLDivElement>) {
    const lista = itens()
    const atual = lista.indexOf(document.activeElement as HTMLElement)
    const focar = (indice: number) => {
      evento.preventDefault()
      lista[(indice + lista.length) % lista.length]?.focus()
    }
    if (evento.key === 'ArrowDown') focar(atual + 1)
    else if (evento.key === 'ArrowUp') focar(atual - 1)
    else if (evento.key === 'Home') focar(0)
    else if (evento.key === 'End') focar(lista.length - 1)
    else if (evento.key === 'Escape') {
      evento.preventDefault()
      fechar()
    } else if (evento.key === 'Tab') setAberto(false)
  }

  function selecionar(acao: () => void) {
    fechar()
    acao()
  }

  return { aberto, alternar: () => setAberto((atual) => !atual), refBotao, refMenu, idMenu, aoTeclarMenu, selecionar }
}
