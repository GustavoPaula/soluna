import { describe, expect, test, vi } from 'vitest'
import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import jwt from '@fastify/jwt'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import AutenticacaoController from '@/autenticacao/autenticacao.controller'
import { tratarErros } from '@/compartilhados/tratador-erros'
import { SessaoMemoria } from '@/test/sessao.memoria'

describe('AutenticacaoController', () => {
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`,
        permissao: 'MEMBRO'
    })

    async function preparar() {
        const repositorio = {
            salvar: vi.fn(),
            alterarPropriedades: vi.fn(),
            desativarUsuario: vi.fn(),
            buscarPorEmail: vi.fn().mockResolvedValue(usuario),
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(usuario)
        }
        const criptografia = { comparar: vi.fn().mockResolvedValue(true), criptografar: vi.fn() }
        const controlador = new AutenticacaoController(repositorio, criptografia, new SessaoMemoria())
        const app = Fastify()
        app.setErrorHandler(tratarErros)
        await app.register(cookie)
        await app.register(jwt, { secret: 'segredo-de-acesso-para-testes', namespace: 'access' })
        await app.register(jwt, {
            secret: 'segredo-de-refresh-para-testes',
            namespace: 'refresh',
            cookie: { cookieName: 'refreshToken', signed: false }
        })
        app.post('/login', (request, reply) => controlador.login(request, reply))
        app.post('/refresh', (request, reply) => controlador.renovarToken(request, reply))
        app.post('/logout', (request, reply) => controlador.logout(request, reply))
        return { app, repositorio, criptografia }
    }

    test('Deve autenticar credenciais válidas e retornar token e cookie sem expor a senha', async () => {
        const { app } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/login', payload: { email: usuario.email, senha: 'senha123' } })
        expect(resposta.statusCode).toBe(200)
        expect(resposta.json()).toEqual({ accessToken: expect.any(String) })
        expect(resposta.cookies[0]).toMatchObject({ name: 'refreshToken', httpOnly: true, sameSite: 'Strict' })
        await app.close()
    })

    test('Deve rejeitar credenciais incorretas sem emitir tokens', async () => {
        const { app, criptografia } = await preparar()
        criptografia.comparar.mockResolvedValue(false)
        const resposta = await app.inject({ method: 'POST', url: '/login', payload: { email: usuario.email, senha: 'incorreta' } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.cookies).toHaveLength(0)
        await app.close()
    })

    test('Deve rejeitar dados de login inválidos', async () => {
        const { app, repositorio } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/login', payload: { email: 'inválido', senha: '' } })
        expect(resposta.statusCode).toBe(400)
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve renovar o token com a permissão atual do usuário', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ permissao: 'ADMIN' }))
        const resposta = await app.inject({ method: 'POST', url: '/refresh', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(resposta.statusCode).toBe(200)
        const conteudoToken = JSON.parse(Buffer.from(resposta.json().accessToken.split('.')[1], 'base64url').toString())
        expect(conteudoToken.permissao).toBe('ADMIN')
        expect(repositorio.buscarPorId).toHaveBeenCalledWith(usuario.id.valor)
        expect(resposta.cookies[0]?.name).toBe('refreshToken')
        await app.close()
    })

    test('Deve rejeitar refresh token inválido', async () => {
        const { app, repositorio } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/refresh', cookies: { refreshToken: 'inválido' } })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.buscarPorId).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar a renovação para usuário desativado', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ deletadoEm: new Date() }))
        const resposta = await app.inject({ method: 'POST', url: '/refresh', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.cookies).toHaveLength(0)
        await app.close()
    })
})
