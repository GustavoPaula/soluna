import { describe, expect, test, vi } from 'vitest'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { SessaoMemoria } from '@/test/sessao.memoria'
import { construirAppTeste } from '@/test/construir-app-teste'

const dependencias = vi.hoisted(() => ({ repositorio: {} as object, hashSenha: {} as object, sessoes: {} as object }))
vi.mock('@/autenticacao/usuario.prisma', () => ({
    UsuarioPrisma: class {
        constructor() {
            return dependencias.repositorio
        }
    }
}))
vi.mock('@/autenticacao/bcrypt-hash-senha', () => ({
    BcryptHashSenha: class {
        constructor() {
            return dependencias.hashSenha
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
            atualizar: vi.fn(),
            buscarPorEmail: vi.fn().mockResolvedValue(usuario),
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(usuario)
        }
        const hashSenha = { comparar: vi.fn().mockResolvedValue(true), gerar: vi.fn() }
        dependencias.repositorio = repositorio
        dependencias.hashSenha = hashSenha
        dependencias.sessoes = new SessaoMemoria()
        const app = await construirAppTeste()
        return { app, repositorio, hashSenha }
    }

    test('Deve autenticar credenciais válidas e retornar token e cookie sem expor a senha', async () => {
        const { app } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        expect(resposta.statusCode).toBe(200)
        expect(resposta.json()).toEqual({ accessToken: expect.any(String) })
        expect(resposta.cookies[0]).toMatchObject({ name: 'refreshToken', httpOnly: true, sameSite: 'Strict' })
        await app.close()
    })

    test('Deve rejeitar credenciais incorretas sem emitir tokens', async () => {
        const { app, hashSenha } = await preparar()
        hashSenha.comparar.mockResolvedValue(false)
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'incorreta' } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.cookies).toHaveLength(0)
        await app.close()
    })

    test('Deve rejeitar dados de login inválidos', async () => {
        const { app, repositorio } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: 'inválido', senha: '' } })
        expect(resposta.statusCode).toBe(400)
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve renovar o token com a permissão atual do usuário', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ permissao: 'ADMIN' }))
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(resposta.statusCode).toBe(200)
        const conteudoToken = JSON.parse(Buffer.from(resposta.json().accessToken.split('.')[1], 'base64url').toString())
        expect(conteudoToken.permissao).toBe('ADMIN')
        expect(repositorio.buscarPorId).toHaveBeenCalledWith(usuario.id.valor)
        expect(resposta.cookies[0]?.name).toBe('refreshToken')
        await app.close()
    })

    test('Deve rejeitar refresh token inválido', async () => {
        const { app, repositorio } = await preparar()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: 'inválido' } })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.buscarPorId).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar a renovação para usuário desativado', async () => {
        const { app, repositorio } = await preparar()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ deletadoEm: new Date() }))
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.cookies).toHaveLength(0)
        await app.close()
    })
})
