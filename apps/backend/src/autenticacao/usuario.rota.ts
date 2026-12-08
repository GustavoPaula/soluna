import type { FastifyInstance } from 'fastify'
import { UsuarioPrisma } from './usuario.prisma'
import { BcryptRepositorio } from './bcrypt.repositorio'
import AutenticacaoController from './autenticacao.controller'
import UsuarioController from './usuario.controller'
import {
    verificarJwt,
    verificarPermissaoUsuario
} from './autenticacao.middleware'

export async function rotasUsuario(app: FastifyInstance) {
    const repositorio = new UsuarioPrisma()
    const criptografia = new BcryptRepositorio()
    const autenticacao = new AutenticacaoController(repositorio, criptografia)
    const usuario = new UsuarioController(repositorio, criptografia)

    app.post('/autenticacao/login', autenticacao.login.bind(autenticacao))
    app.post(
        '/autenticacao/renovar',
        autenticacao.renovarToken.bind(autenticacao)
    )
    app.post('/usuarios', usuario.cadastrar.bind(usuario))

    app.get(
        '/usuarios/perfil',
        { onRequest: [verificarJwt] },
        usuario.perfil.bind(usuario)
    )
    app.patch(
        '/usuarios/perfil/nome',
        { onRequest: [verificarJwt] },
        usuario.alterarNome.bind(usuario)
    )
    app.patch(
        '/usuarios/perfil/email',
        { onRequest: [verificarJwt] },
        usuario.alterarEmail.bind(usuario)
    )
    app.patch(
        '/usuarios/perfil/senha',
        { onRequest: [verificarJwt] },
        usuario.alterarSenha.bind(usuario)
    )

    app.patch(
        '/usuarios/:id/permissao',
        { onRequest: [verificarJwt, verificarPermissaoUsuario('ADMIN')] },
        usuario.alterarPermissao.bind(usuario)
    )
    app.delete(
        '/usuarios/:id',
        { onRequest: [verificarJwt, verificarPermissaoUsuario('ADMIN')] },
        usuario.desativar.bind(usuario)
    )
}
