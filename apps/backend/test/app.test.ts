import { describe, expect, test, vi } from 'vitest'
import { construirAppTeste } from '@/test/construir-app-teste'

vi.mock('@soluna/bd/prisma/client', () => ({ prisma: {} }))

describe('Construção do app', () => {
    test('Deve registrar no log o erro interno inesperado', async () => {
        const linhas: string[] = []
        const app = await construirAppTeste({ logger: { level: 'error', stream: { write: (linha: string) => linhas.push(linha) } } })
        app.get('/falha', async () => {
            throw new Error('Detalhes internos')
        })

        const resposta = await app.inject({ method: 'GET', url: '/falha' })

        expect(resposta.statusCode).toBe(500)
        expect(linhas).toHaveLength(1)
        expect(JSON.parse(linhas[0]!)).toMatchObject({ level: 50, err: { message: 'Detalhes internos' } })
        await app.close()
    })

    test('Deve desconectar o banco ao fechar o app', async () => {
        const aoFechar = vi.fn().mockResolvedValue(undefined)
        const app = await construirAppTeste({ aoFechar })
        await app.ready()

        expect(aoFechar).not.toHaveBeenCalled()
        await app.close()

        expect(aoFechar).toHaveBeenCalledOnce()
    })
})
