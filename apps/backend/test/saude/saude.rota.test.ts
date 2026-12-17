import Fastify from 'fastify'
import { describe, expect, test, vi } from 'vitest'
import { rotasSaude } from '@/saude/saude.rota'
import { construirAppTeste } from '@/test/construir-app-teste'

describe('Rota de verificação de saúde', () => {
    test('Deve responder 200 sem autenticação quando o banco estiver disponível', async () => {
        const { app, verificarBanco } = await construirAppTeste()
        const resposta = await app.inject({ method: 'GET', url: '/saude' })
        expect(resposta.statusCode).toBe(200)
        expect(resposta.json()).toEqual({ status: 'ok' })
        expect(verificarBanco).toHaveBeenCalledOnce()
        await app.close()
    })

    test('Deve responder 503 quando o banco recusar a conexão', async () => {
        const { app, verificarBanco } = await construirAppTeste()
        verificarBanco.mockRejectedValue(new Error('connect ECONNREFUSED'))
        const resposta = await app.inject({ method: 'GET', url: '/saude' })
        expect(resposta.statusCode).toBe(503)
        expect(resposta.json()).toEqual({ status: 'indisponivel' })
        await app.close()
    })

    test('Deve responder 503 quando o banco não responder dentro do limite de tempo', async () => {
        const app = Fastify()
        const verificarBanco = vi.fn(() => new Promise(() => {}))
        await app.register(rotasSaude, { verificarBanco, limiteMs: 20 })
        const resposta = await app.inject({ method: 'GET', url: '/saude' })
        expect(resposta.statusCode).toBe(503)
        await app.close()
    })
})
