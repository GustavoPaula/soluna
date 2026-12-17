import { describe, expect, test } from 'vitest'
import Fastify from 'fastify'
import { ErroValidacao } from '@soluna/modulos/compartilhados/erros/erro-validacao'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@soluna/modulos/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@soluna/modulos/compartilhados/erros/erro-nao-encontrado'
import { ErroDuplicidade } from '@soluna/modulos/compartilhados/erros/erro-duplicidade'
import { ErroRegraNegocio } from '@soluna/modulos/compartilhados/erros/erro-regra-negocio'
import { tratarErros } from '@/compartilhados/tratador-erros'

describe('Tratamento HTTP de erros', () => {
    test.each([
        { tipo: ErroValidacao, status: 400 },
        { tipo: ErroNaoAutenticado, status: 401 },
        { tipo: ErroNaoAutorizado, status: 403 },
        { tipo: ErroNaoEncontrado, status: 404 },
        { tipo: ErroDuplicidade, status: 409 },
        { tipo: ErroRegraNegocio, status: 422 }
    ])('Deve converter $tipo.name para o status $status preservando código e mensagem', async ({ tipo, status }) => {
        const app = Fastify()
        app.setErrorHandler(tratarErros)
        app.get('/', async () => {
            throw new tipo('CODIGO_EXEMPLO', 'Mensagem de exemplo')
        })
        const resposta = await app.inject({ method: 'GET', url: '/' })
        expect(resposta.statusCode).toBe(status)
        expect(resposta.json()).toEqual({ codigo: 'CODIGO_EXEMPLO', mensagem: 'Mensagem de exemplo' })
        await app.close()
    })

    test('Deve responder com o status da classe base para uma subclasse de erro de domínio', async () => {
        class ErroEmailBloqueado extends ErroValidacao {}
        const app = Fastify()
        app.setErrorHandler(tratarErros)
        app.get('/', async () => {
            throw new ErroEmailBloqueado('EMAIL_BLOQUEADO', 'E-mail bloqueado')
        })
        const resposta = await app.inject({ method: 'GET', url: '/' })
        expect(resposta.statusCode).toBe(400)
        expect(resposta.json()).toEqual({ codigo: 'EMAIL_BLOQUEADO', mensagem: 'E-mail bloqueado' })
        await app.close()
    })

    test('Deve ocultar detalhes de erros internos inesperados', async () => {
        const app = Fastify()
        app.setErrorHandler(tratarErros)
        app.get('/', async () => {
            throw new Error('Detalhes internos')
        })
        const resposta = await app.inject({ method: 'GET', url: '/' })
        expect(resposta.statusCode).toBe(500)
        expect(resposta.json()).toEqual({ codigo: 'ERRO_INTERNO', mensagem: 'Erro interno do servidor.' })
        await app.close()
    })

    test('Deve preservar o status de requisição malformada do Fastify', async () => {
        const app = Fastify()
        app.setErrorHandler(tratarErros)
        app.post('/', async () => ({ ok: true }))
        const resposta = await app.inject({ method: 'POST', url: '/', headers: { 'content-type': 'application/json' }, payload: '{' })
        expect(resposta.statusCode).toBe(400)
        expect(resposta.json()).toEqual({ codigo: 'REQUISICAO_INVALIDA', mensagem: 'Requisição inválida.' })
        await app.close()
    })
})
