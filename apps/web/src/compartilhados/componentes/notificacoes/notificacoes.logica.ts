import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { TipoAlerta } from '@/compartilhados/componentes/alerta/alerta.componente'

export type Notificacao = { id: number; tipo: TipoAlerta; mensagem: string }
export type Notificar = (notificacao: { mensagem: string; tipo?: TipoAlerta }) => void

export const ContextoNotificacoes = createContext<Notificar | null>(null)

/** Mostra uma notificação passageira (ex.: "Usuário cadastrado."). Exige `ProvedorNotificacoes` acima na árvore. */
export function useNotificar(): Notificar {
  const notificar = useContext(ContextoNotificacoes)
  if (!notificar) throw new Error('useNotificar precisa estar dentro de ProvedorNotificacoes.')
  return notificar
}

/** Fila de notificações: cada uma some sozinha depois de `duracaoMs` ou ao ser fechada. */
export function useFilaNotificacoes(duracaoMs: number) {
  const [fila, setFila] = useState<Notificacao[]>([])
  const proximoId = useRef(0)
  const temporizadores = useRef(new Map<number, number>())

  const remover = useCallback((id: number) => {
    window.clearTimeout(temporizadores.current.get(id))
    temporizadores.current.delete(id)
    setFila((atual) => atual.filter((notificacao) => notificacao.id !== id))
  }, [])

  const notificar = useCallback<Notificar>(({ mensagem, tipo = 'sucesso' }) => {
    const id = ++proximoId.current
    setFila((atual) => [...atual, { id, tipo, mensagem }])
    temporizadores.current.set(id, window.setTimeout(() => remover(id), duracaoMs))
  }, [duracaoMs, remover])

  useEffect(() => {
    const ativos = temporizadores.current
    return () => ativos.forEach((temporizador) => window.clearTimeout(temporizador))
  }, [])

  return { fila, notificar, remover }
}
