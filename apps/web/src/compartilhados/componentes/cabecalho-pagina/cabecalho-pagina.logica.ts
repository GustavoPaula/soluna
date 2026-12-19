import { useEffect } from 'react'

/** Título da aba do navegador: "<página> | Soluna". */
export function useTituloDocumento(titulo: string) {
  useEffect(() => {
    document.title = `${titulo} | Soluna`
  }, [titulo])
}
