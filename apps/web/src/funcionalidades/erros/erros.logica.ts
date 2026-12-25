import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { verificarSaude, type SituacaoServidor } from './saude.api'

/** Intervalo entre as verificações automáticas de `GET /saude` na tela de servidor indisponível. */
export const INTERVALO_SAUDE_MS = 10_000

const descricoesServidor: Record<SituacaoServidor | 'verificando', string> = {
  verificando: 'Não foi possível verificar sua sessão. Verificando o servidor...',
  'sem-resposta': 'O servidor não respondeu. Verifique sua conexão com a internet.',
  'banco-indisponivel': 'O servidor está no ar, mas o banco de dados não respondeu.',
  'no-ar': 'O servidor respondeu, mas não foi possível verificar sua sessão.',
}

/**
 * Tela de servidor indisponível: consulta `GET /saude` a cada 10 segundos para explicar o problema.
 * Quando o servidor volta (estava fora e passou a responder), tenta restaurar a sessão sozinha. Se ele já
 * respondia ao abrir a tela, não tenta de novo sozinha, para não entrar em ciclo: o problema é outro.
 */
export function useServidorIndisponivel(aoTentarNovamente: () => void) {
  const consulta = useQuery({
    queryKey: ['saude'],
    queryFn: verificarSaude,
    retry: false,
    gcTime: 0,
    refetchInterval: (query) => (query.state.data === 'no-ar' ? false : INTERVALO_SAUDE_MS),
  })
  const situacao = consulta.data ?? 'verificando'
  const anterior = useRef<SituacaoServidor | 'verificando'>('verificando')
  const tentar = useRef(aoTentarNovamente)
  tentar.current = aoTentarNovamente

  useEffect(() => {
    const estavaFora = anterior.current === 'sem-resposta' || anterior.current === 'banco-indisponivel'
    anterior.current = situacao
    if (situacao === 'no-ar' && estavaFora) tentar.current()
  }, [situacao])

  return {
    descricao: descricoesServidor[situacao],
    tentandoSozinha: situacao === 'sem-resposta' || situacao === 'banco-indisponivel',
  }
}

/** Erro ao baixar o arquivo de uma página carregada sob demanda (nova versão publicada, conexão caiu). */
export function ehFalhaAoCarregarPagina(erro: unknown) {
  if (!(erro instanceof Error)) return false
  return erro.name === 'ChunkLoadError' || /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(erro.message)
}

export function recarregarPagina() {
  window.location.reload()
}
