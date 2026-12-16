import type { FastifyInstance } from 'fastify'
import { UsuarioPrisma } from '@/autenticacao/usuario.prisma'
import { BcryptHashSenha } from '@/autenticacao/bcrypt-hash-senha'
import AutenticacaoController from '@/autenticacao/autenticacao.controller'
import UsuarioController from '@/autenticacao/usuario.controller'
import { SessaoPrisma } from '@/autenticacao/sessao.prisma'
import ValidarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import { verificarJwt, verificarPermissaoUsuario } from '@/autenticacao/autenticacao.middleware'

export async function rotasUsuario(app: FastifyInstance) {
    const repositorio = new UsuarioPrisma()
    const hashSenha = new BcryptHashSenha()
    const sessoes = new SessaoPrisma()
    const autenticacao = new AutenticacaoController(repositorio, hashSenha, sessoes)
    const usuario = new UsuarioController(repositorio, hashSenha, sessoes)
    const autenticar = verificarJwt(new ValidarSessaoUsuarioCasoDeUso(repositorio), new ValidarSessaoCasoDeUso(sessoes))
    app.decorateRequest('usuarioAutenticado', null)

    app.post('/autenticacao/login', autenticacao.login.bind(autenticacao))
    app.post('/autenticacao/logout', autenticacao.logout.bind(autenticacao))
    app.post('/autenticacao/renovar', autenticacao.renovarToken.bind(autenticacao))
    app.post('/usuarios', { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] }, usuario.cadastrar.bind(usuario))
    app.get('/usuarios', { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] }, usuario.listar.bind(usuario))

    app.get('/usuarios/perfil', { onRequest: [autenticar] }, usuario.perfil.bind(usuario))
    app.patch('/usuarios/perfil/nome', { onRequest: [autenticar] }, usuario.alterarNome.bind(usuario))
    app.patch('/usuarios/perfil/email', { onRequest: [autenticar] }, usuario.alterarEmail.bind(usuario))
    app.patch('/usuarios/perfil/senha', { onRequest: [autenticar] }, usuario.alterarSenha.bind(usuario))

    app.patch('/usuarios/:id/permissao', { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] }, usuario.alterarPermissao.bind(usuario))
    app.delete('/usuarios/:id', { onRequest: [autenticar, verificarPermissaoUsuario('ADMIN')] }, usuario.desativar.bind(usuario))
}
