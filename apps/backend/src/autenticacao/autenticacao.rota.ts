import type { FastifyPluginAsync } from 'fastify'
import type { AutenticacaoController } from '@/autenticacao/autenticacao.controller'

export type OpcoesRotasAutenticacao = {
    controller: AutenticacaoController
}

export const rotasAutenticacao: FastifyPluginAsync<OpcoesRotasAutenticacao> = async (app, { controller }) => {
    app.post('/autenticacao/login', controller.login.bind(controller))
    app.post('/autenticacao/renovar', controller.renovarToken.bind(controller))
    app.post('/autenticacao/logout', controller.logout.bind(controller))
}
