import { describe, expect, test, vi } from 'vitest'
import Fastify from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyJwt from '@fastify/jwt'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { rotasUsuario } from '@/autenticacao/usuario.rota'
import { tratarErros } from '@/compartilhados/tratador-erros'
import { SessaoMemoria } from '@/test/sessao.memoria'

const dependencias = vi.hoisted(() => ({ repositorio: {} as object, criptografia: {} as object, sessoes: {} as object }))
vi.mock('@/autenticacao/usuario.prisma', () => ({
    UsuarioPrisma: class {
        constructor() {
            return dependencias.repositorio
        }
    }
}))
vi.mock('@/autenticacao/bcrypt.repositorio', () => ({
    BcryptRepositorio: class {
        constructor() {
            return dependencias.criptografia
        }
    }
}))
vi.mock('@/autenticacao/sessao.prisma', () => ({
    SessaoPrisma: class {
        constructor() {
            return dependencias.sessoes
        }
    }
}))

describe('Rotas de usuário', () => {
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        permissao: 'MEMBRO',
        senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    })

    async function preparar() {
        const repositorio = {
            salvar: vi.fn().mockResolvedValue(undefined),
            alterarPropriedades: vi.fn().mockResolvedValue(undefined),
            desativarUsuario: vi.fn().mockResolvedValue(undefined),
            buscarPorEmail: vi.fn().mockResolvedValue(usuario),
            buscarPorId: vi.fn().mockResolvedValue(usuario)
        }
        const criptografia = { comparar: vi.fn().mockResolvedValue(true), criptografar: vi.fn().mockResolvedValue(usuario.senha) }
        dependencias.repositorio = repositorio
        dependencias.criptografia = criptografia
        dependencias.sessoes = new SessaoMemoria()
        const app = Fastify()
        app.setErrorHandler(tratarErros)
        app.register(fastifyCookie)
        app.register(fastifyJwt, { secret: 'segredo-de-acesso-para-testes-123', namespace: 'access' })
        app.register(fastifyJwt, {
            secret: 'segredo-de-renovacao-para-testes-123',
            namespace: 'refresh',
            cookie: { cookieName: 'refreshToken', signed: false }
        })
        await app.register(rotasUsuario)
        return { app, repositorio }
    }

    test('Deve autenticar e renovar o acesso com o cookie emitido pelo servidor', async () => {
        const { app } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        expect(login.statusCode).toBe(200)
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(perfil.statusCode).toBe(200)
        expect(perfil.json()).toEqual(usuario.paraJSON())
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(renovacao.statusCode).toBe(200)
        expect(renovacao.json().accessToken).toEqual(expect.any(String))
        await app.close()
    })

    test('Deve revogar acesso e renovação da sessão ao realizar logout', async () => {
        const { app } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const logout = await app.inject({ method: 'POST', url: '/autenticacao/logout', cookies: { refreshToken } })
        expect(logout.statusCode).toBe(204)
        expect(logout.cookies[0]).toMatchObject({ name: 'refreshToken', value: '', path: '/' })
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(perfil.statusCode).toBe(401)
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(renovacao.statusCode).toBe(401)
        await app.close()
    })

    test('Deve manter outra sessão ativa após o logout', async () => {
        const { app } = await preparar()
        const payload = { email: usuario.email, senha: 'senha123' }
        const primeiro = await app.inject({ method: 'POST', url: '/autenticacao/login', payload })
        const segundo = await app.inject({ method: 'POST', url: '/autenticacao/login', payload })
        await app.inject({ method: 'POST', url: '/autenticacao/logout', cookies: { refreshToken: primeiro.cookies[0]!.value } })
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${segundo.json().accessToken}` } })
        expect(perfil.statusCode).toBe(200)
        await app.close()
    })

    test('Deve rejeitar o refresh token anterior após a rotação', async () => {
        const { app } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(renovacao.statusCode).toBe(200)
        const repeticao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(repeticao.statusCode).toBe(401)
        const seguinte = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: renovacao.cookies[0]!.value } })
        expect(seguinte.statusCode).toBe(200)
        await app.close()
    })

    test('Deve aceitar somente uma renovação concorrente para o mesmo refresh token', async () => {
        const { app } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const respostas = await Promise.all(Array.from({ length: 2 }, () => app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })))
        expect(respostas.map((resposta) => resposta.statusCode).sort()).toEqual([200, 401])
        await app.close()
    })

    test('Deve informar falha ao tentar encerrar sessão com refresh token já rotacionado', async () => {
        const { app } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        const logout = await app.inject({ method: 'POST', url: '/autenticacao/logout', cookies: { refreshToken } })
        expect(logout.statusCode).toBe(401)
        await app.close()
    })

    test('Deve permitir logout sem cookie', async () => {
        const { app } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/logout' })
        expect(resposta.statusCode).toBe(204)
        await app.close()
    })

    test('Deve rejeitar token de renovação em uma rota de acesso', async () => {
        const { app } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.cookies[0]!.value}` } })
        expect(resposta.statusCode).toBe(401)
        await app.close()
    })

    test('Deve impedir cadastro de usuário sem autenticação', async () => {
        const { app, repositorio } = await preparar()
        const resposta = await app.inject({
            method: 'POST',
            url: '/usuarios',
            payload: { nomeCompleto: 'Maria Silva', email: 'maria@example.com', senha: 'senha123', permissao: 'ADMIN' }
        })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.salvar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve permitir cadastro de membro por administrador ativo', async () => {
        const { app, repositorio } = await preparar()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValueOnce(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorEmail.mockResolvedValue(null)
        const resposta = await app.inject({
            method: 'POST',
            url: '/usuarios',
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { nomeCompleto: 'Maria Silva', email: 'maria@example.com', senha: 'senha123', permissao: 'MEMBRO' }
        })
        expect(resposta.statusCode).toBe(201)
        expect(repositorio.salvar).toHaveBeenCalledWith(expect.objectContaining({ email: usuario.email, permissao: 'MEMBRO' }))
        await app.close()
    })

    test('Deve usar o usuário autenticado ao atualizar o próprio nome', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: '/usuarios/perfil/nome',
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novoNomeCompleto: 'Maria Oliveira' }
        })
        expect(resposta.statusCode).toBe(204)
        expect(repositorio.alterarPropriedades).toHaveBeenCalledWith(usuario.id.valor, { nomeCompleto: 'Maria Oliveira' })
        await app.close()
    })

    test('Deve negar operações administrativas quando a permissão tiver sido revogada', async () => {
        const { app, repositorio } = await preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.clonar({ permissao: 'ADMIN' }))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${usuario.id.valor}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve permitir que administrador ativo desative um usuário', async () => {
        const { app, repositorio } = await preparar()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${usuario.id.valor}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(204)
        expect(repositorio.desativarUsuario).toHaveBeenCalledWith(usuario.id.valor, expect.any(Date))
        await app.close()
    })

    test('Deve rejeitar acesso ao perfil sem token', async () => {
        const { app, repositorio } = await preparar()
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil' })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.buscarPorId).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve impedir que membro altere permissão de usuário', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: `/usuarios/${usuario.id.valor}/permissao`,
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novaPermissao: 'ADMIN' }
        })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.alterarPropriedades).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar token válido quando o usuário tiver sido desativado', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ deletadoEm: new Date() }))
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(401)
        await app.close()
    })

    test('Deve rejeitar token válido quando o usuário não existir mais', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(null)
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(401)
        await app.close()
    })

    test('Deve negar alteração de permissão após revogação de administrador', async () => {
        const { app, repositorio } = await preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.clonar({ permissao: 'ADMIN' }))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: `/usuarios/${usuario.id.valor}/permissao`,
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novaPermissao: 'ADMIN' }
        })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.alterarPropriedades).not.toHaveBeenCalled()
        await app.close()
    })
})
