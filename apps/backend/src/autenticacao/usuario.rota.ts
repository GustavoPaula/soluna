import type { FastifyInstance } from 'fastify'
import { UsuarioPrisma } from '@/autenticacao/usuario.prisma'
import { BcryptRepositorio } from '@/autenticacao/bcrypt.repositorio'
import AutenticacaoController from '@/autenticacao/autenticacao.controller'
import UsuarioController from '@/autenticacao/usuario.controller'
import { SessaoPrisma } from '@/autenticacao/sessao.prisma'
import ValidarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import { verificarJwt, verificarPermissaoUsuario } from '@/autenticacao/autenticacao.middleware'

export async function rotasUsuario(app: FastifyInstance) {
    const repositorio = new UsuarioPrisma()
    const criptografia = new BcryptRepositorio()
    const sessoes = new SessaoPrisma()
    const autenticacao = new AutenticacaoController(repositorio, criptografia, sessoes)
    const usuario = new UsuarioController(repositorio, criptografia, sessoes)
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
