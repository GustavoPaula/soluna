import type { FastifyPluginAsync } from 'fastify'
import type { UsuarioController } from '@/usuarios/usuario.controller'
import { verificarSupervisor, type VerificacaoJwt } from '@/autenticacao/autenticacao.middleware'

export type OpcoesRotasUsuarios = {
    controller: UsuarioController
    autenticar: VerificacaoJwt
}

export const rotasUsuarios: FastifyPluginAsync<OpcoesRotasUsuarios> = async (app, { controller, autenticar }) => {
    const autenticado = { onRequest: [autenticar] }
    const supervisor = { onRequest: [autenticar, verificarSupervisor()] }

    app.post('/usuarios', supervisor, controller.cadastrar.bind(controller))
    app.get('/usuarios', supervisor, controller.listar.bind(controller))

    app.get('/usuarios/perfil', autenticado, controller.perfil.bind(controller))
    app.patch('/usuarios/perfil/nome', autenticado, controller.alterarNome.bind(controller))
    app.patch('/usuarios/perfil/email', autenticado, controller.alterarEmail.bind(controller))
    app.patch('/usuarios/perfil/senha', autenticado, controller.alterarSenha.bind(controller))

    app.patch('/usuarios/:id/permissao', supervisor, controller.alterarPermissao.bind(controller))
    app.delete('/usuarios/:id', supervisor, controller.desativar.bind(controller))
}
