import { useId, useState } from 'react'

type EntradaIdsCampo = { id?: string | undefined; erro?: string | undefined; ajuda?: string | undefined }

/** Liga rótulo, ajuda e erro ao controle (`htmlFor`, `aria-describedby`, `aria-invalid`). */
export function useIdsCampo({ id, erro, ajuda }: EntradaIdsCampo) {
  const gerado = useId()
  const idCampo = id ?? gerado
  const idErro = `${idCampo}-erro`
  const idAjuda = `${idCampo}-ajuda`
  const descritoPor = [erro && idErro, ajuda && idAjuda].filter(Boolean).join(' ') || undefined
  return { idCampo, idErro, idAjuda, descritoPor, invalido: Boolean(erro) }
}

/** Alterna a senha entre visível e oculta. */
export function useMostrarSenha() {
  const [visivel, setVisivel] = useState(false)
  return {
    visivel,
    tipo: visivel ? 'text' : 'password',
    rotuloAcao: visivel ? 'Ocultar' : 'Mostrar',
    alternar: () => setVisivel((atual) => !atual),
  } as const
}
