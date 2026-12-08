import type { FastifyInstance } from 'fastify'
import { UsuarioPrisma } from './usuario.prisma'
import { BcryptRepositorio } from './bcrypt.repositorio'
import AutenticacaoController from './autenticacao.controller'
import UsuarioController from './usuario.controller'
import ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import {
    verificarJwt,
    verificarPermissaoUsuario
} from './autenticacao.middleware'

export async function rotasUsuario(app: FastifyInstance) {
    const repositorio = new UsuarioPrisma()
    const criptografia = new BcryptRepositorio()
    const autenticacao = new AutenticacaoController(repositorio, criptografia)
    const usuario = new UsuarioController(repositorio, criptografia)
    const autenticar = verificarJwt(new ValidarSessaoUsuarioCasoDeUso(repositorio))
    app.decorateRequest('usuarioAutenticado', null)

    app.post('/autenticacao/login', autenticacao.login.bind(autenticacao))
    app.post(
        '/autenticacao/renovar',
        autenticacao.renovarToken.bind(autenticacao)
    )
    app.post(
        '/usuarios',
        { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] },
        usuario.cadastrar.bind(usuario)
    )

    app.get(
        '/usuarios/perfil',
        { onRequest: [autenticar] },
        usuario.perfil.bind(usuario)
    )
    app.patch(
        '/usuarios/perfil/nome',
        { onRequest: [autenticar] },
        usuario.alterarNome.bind(usuario)
    )
    app.patch(
        '/usuarios/perfil/email',
        { onRequest: [autenticar] },
        usuario.alterarEmail.bind(usuario)
    )
    app.patch(
        '/usuarios/perfil/senha',
        { onRequest: [autenticar] },
        usuario.alterarSenha.bind(usuario)
    )

    app.patch(
        '/usuarios/:id/permissao',
        { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] },
        usuario.alterarPermissao.bind(usuario)
    )
    app.delete(
        '/usuarios/:id',
        { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] },
        usuario.desativar.bind(usuario)
    )
}
