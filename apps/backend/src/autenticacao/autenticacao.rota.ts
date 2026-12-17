import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify'
import type { AutenticacaoController } from '@/autenticacao/autenticacao.controller'

export type OpcoesRotasAutenticacao = {
    controller: AutenticacaoController
}

/** Janela dos limites de tentativas de login. */
export const JANELA_LIMITE_LOGIN = '1 minute'
/** Tentativas de login por IP e e-mail na janela: freia a força bruta contra uma conta. */
export const LIMITE_LOGIN_POR_EMAIL = 5
/** Tentativas de login por IP na janela, com qualquer e-mail: freia quem testa muitas contas. */
export const LIMITE_LOGIN_POR_IP = 20

/** E-mail do corpo, normalizado, só para a chave do limite. Corpo inválido conta como e-mail vazio (o Zod recusa depois). */
function emailDaRequisicao(request: FastifyRequest): string {
    const corpo = request.body as { email?: unknown } | undefined
    return typeof corpo?.email === 'string' ? corpo.email.trim().toLowerCase() : ''
}

export const rotasAutenticacao: FastifyPluginAsync<OpcoesRotasAutenticacao> = async (app, { controller }) => {
    // createRateLimit, e não rateLimit: o plugin só deixa um hook rateLimit rodar por requisição, e aqui são dois limites.
    const limitesLogin = [
        app.createRateLimit({ max: LIMITE_LOGIN_POR_IP, timeWindow: JANELA_LIMITE_LOGIN, keyGenerator: (request) => `login-ip:${request.ip}` }),
        app.createRateLimit({
            max: LIMITE_LOGIN_POR_EMAIL,
            timeWindow: JANELA_LIMITE_LOGIN,
            keyGenerator: (request) => `login-email:${request.ip}:${emailDaRequisicao(request)}`
        })
    ]

    // preHandler, e não onRequest: o limite por e-mail precisa do corpo já lido.
    async function limitarLogin(request: FastifyRequest, reply: FastifyReply) {
        for (const verificar of limitesLogin) {
            const resultado = await verificar(request)
            if (!resultado.isAllowed && resultado.isExceeded) {
                reply.header('retry-after', resultado.ttlInSeconds)
                throw Object.assign(new Error('Limite de tentativas de login excedido'), { statusCode: 429 })
            }
        }
    }

    app.post('/autenticacao/login', { preHandler: limitarLogin }, controller.login.bind(controller))
    app.post('/autenticacao/renovar', controller.renovarToken.bind(controller))
    app.post('/autenticacao/logout', controller.logout.bind(controller))
}
