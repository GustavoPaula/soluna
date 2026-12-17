import type { FastifyPluginAsync } from 'fastify'

export type OpcoesRotasSaude = {
    /** Confere a conexão com o banco; rejeita se ele não responder. */
    verificarBanco: () => Promise<unknown>
    /** Tempo máximo de espera pelo banco. Padrão: 2000 ms. */
    limiteMs?: number
}

/** Rejeita se `promessa` não terminar em `ms` milissegundos. */
function comLimiteDeTempo<T>(promessa: Promise<T>, ms: number): Promise<T> {
    let temporizador: NodeJS.Timeout | undefined
    const tempoEsgotado = new Promise<never>((_, rejeitar) => {
        temporizador = setTimeout(() => rejeitar(new Error(`O banco não respondeu em ${ms} ms`)), ms)
    })
    return Promise.race([promessa, tempoEsgotado]).finally(() => clearTimeout(temporizador))
}

/** `GET /saude`: público, para o orquestrador ou balanceador saber se a API consegue atender. */
export const rotasSaude: FastifyPluginAsync<OpcoesRotasSaude> = async (app, { verificarBanco, limiteMs = 2000 }) => {
    app.get('/saude', async (request, reply) => {
        try {
            await comLimiteDeTempo(verificarBanco(), limiteMs)
            return reply.send({ status: 'ok' })
        } catch (erro) {
            request.log.warn({ err: erro }, 'Verificação de saúde falhou: banco indisponível')
            return reply.status(503).send({ status: 'indisponivel' })
        }
    })
}
