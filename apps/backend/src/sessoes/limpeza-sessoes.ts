import type { FastifyBaseLogger } from 'fastify'
import type LimparSessoesEncerradasCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/limpar-sessoes-encerradas.caso.de.uso'

export const INTERVALO_LIMPEZA_SESSOES_MS = 24 * 60 * 60 * 1000

/**
 * Apaga as sessões encerradas agora e depois a cada `intervaloMs`. Uma falha só vai para o log: o servidor continua.
 * O temporizador não segura o processo aberto. Retorna a função que cancela o agendamento.
 */
export function agendarLimpezaSessoes(
    limparSessoes: Pick<LimparSessoesEncerradasCasoDeUso, 'executar'>,
    log: Pick<FastifyBaseLogger, 'info' | 'error'>,
    intervaloMs = INTERVALO_LIMPEZA_SESSOES_MS
): () => void {
    const limpar = async () => {
        try {
            const apagadas = await limparSessoes.executar()
            log.info({ apagadas }, 'Limpeza de sessões encerradas concluída')
        } catch (erro) {
            log.error({ err: erro }, 'Falha na limpeza de sessões encerradas')
        }
    }

    void limpar()
    const temporizador = setInterval(() => void limpar(), intervaloMs)
    temporizador.unref()
    return () => clearInterval(temporizador)
}
