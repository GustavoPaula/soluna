import type { FastifyPluginAsync } from 'fastify'
import type { UsuarioController } from '@/usuarios/usuario.controller'
import { verificarAdministrador, type VerificacaoJwt } from '@/autenticacao/autenticacao.middleware'

export type OpcoesRotasUsuarios = {
    controller: UsuarioController
    autenticar: VerificacaoJwt
}

export const rotasUsuarios: FastifyPluginAsync<OpcoesRotasUsuarios> = async (app, { controller, autenticar }) => {
    const autenticado = { onRequest: [autenticar] }
    const administrador = { onRequest: [autenticar, verificarAdministrador()] }

    app.post('/usuarios', administrador, controller.cadastrar.bind(controller))
    app.get('/usuarios', administrador, controller.listar.bind(controller))

    app.get('/usuarios/perfil', autenticado, controller.perfil.bind(controller))
    app.patch('/usuarios/perfil/nome', autenticado, controller.alterarNome.bind(controller))
    app.patch('/usuarios/perfil/email', autenticado, controller.alterarEmail.bind(controller))
    app.patch('/usuarios/perfil/senha', autenticado, controller.alterarSenha.bind(controller))

    app.patch('/usuarios/:id/permissao', administrador, controller.alterarPermissao.bind(controller))
    app.delete('/usuarios/:id', administrador, controller.desativar.bind(controller))
}
