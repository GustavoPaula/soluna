import type { ReactNode } from 'react'
import { estilosNotificacoes } from './notificacoes.estilos'
import { ContextoNotificacoes, useFilaNotificacoes } from './notificacoes.logica'

type PropsProvedorNotificacoes = {
  children: ReactNode
  /** Tempo até cada notificação sumir sozinha. */
  duracaoMs?: number
}

/** Fornece `useNotificar()` às telas e mostra as notificações no canto inferior direito. */
export function ProvedorNotificacoes({ children, duracaoMs = 5000 }: PropsProvedorNotificacoes) {
  const { fila, notificar, remover } = useFilaNotificacoes(duracaoMs)
  const s = estilosNotificacoes()
  return (
    <ContextoNotificacoes.Provider value={notificar}>
      {children}
      {/* A região existe sempre: leitores de tela só anunciam o que entra numa região viva já presente. */}
      <div role="region" aria-label="Notificações" aria-live="polite" className={s.regiao()}>
        {fila.map((notificacao) => (
          <div key={notificacao.id} className={estilosNotificacoes({ tipo: notificacao.tipo }).item()}>
            <p className={s.mensagem()}>{notificacao.mensagem}</p>
            <button type="button" onClick={() => remover(notificacao.id)} aria-label="Fechar notificação" className={s.fechar()}>×</button>
          </div>
        ))}
      </div>
    </ContextoNotificacoes.Provider>
  )
}
