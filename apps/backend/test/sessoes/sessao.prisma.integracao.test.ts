import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { ClientePrisma } from '@soluna/bd/prisma/client'
import type { SessaoPrisma as RepositorioPrisma } from '@/sessoes/sessao.prisma'

// As sessões usam datas do ano 2000, para a limpeza não alcançar dados reais do banco local.
describe.skipIf(process.env.TESTAR_POSTGRES !== '1')('Repositório de sessões no PostgreSQL', () => {
    let prisma: ClientePrisma
    let repositorio: RepositorioPrisma
    const usuarioId = randomUUID()
    const data = (dia: number) => new Date(Date.UTC(2000, 0, dia))
    const hash = 'a'.repeat(64)

    beforeAll(async () => {
        const { env } = await import('@/compartilhados/env.js')
        prisma = (await import('@soluna/bd/prisma/client')).criarPrisma(env.DATABASE_URL)
        const { SessaoPrisma } = await import('@/sessoes/sessao.prisma.js')
        repositorio = new SessaoPrisma(prisma)
        await prisma.usuario.create({
            data: {
                id: usuarioId,
                nomeCompleto: 'Usuario Teste',
                email: `teste-sessoes-${usuarioId}@example.com`,
                senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`,
                permissao: 'MEMBRO'
            }
        })
    })

    afterAll(async () => {
        if (prisma) {
            await prisma.sessao.deleteMany({ where: { usuarioId } })
            await prisma.usuario.deleteMany({ where: { id: usuarioId } })
            await prisma.$disconnect()
        }
    })

    test('Deve remover somente sessões encerradas antes da data informada', async () => {
        const sessoes = {
            expirada: { expiraEm: data(5), revogadaEm: null },
            revogada: { expiraEm: data(20), revogadaEm: data(3) },
            expiradaDepois: { expiraEm: data(15), revogadaEm: null },
            revogadaDepois: { expiraEm: data(20), revogadaEm: data(12) }
        }
        const ids = Object.fromEntries(Object.keys(sessoes).map((nome) => [nome, randomUUID()]))
        await prisma.sessao.createMany({
            data: Object.entries(sessoes).map(([nome, datas]) => ({ id: ids[nome]!, usuarioId, refreshTokenHash: hash, criadaEm: data(1), ...datas }))
        })

        const removidas = await repositorio.removerEncerradas(data(10))

        expect(removidas).toBe(2)
        const restantes = await prisma.sessao.findMany({ where: { usuarioId }, select: { id: true } })
        expect(restantes.map(({ id }) => id).sort()).toEqual([ids.expiradaDepois, ids.revogadaDepois].sort())
        await prisma.sessao.deleteMany({ where: { usuarioId } })
    })

    test('Deve revogar as outras sessões ativas do usuário e manter a atual', async () => {
        const [atual, outra, jaRevogada] = [randomUUID(), randomUUID(), randomUUID()]
        await prisma.sessao.createMany({
            data: [
                { id: atual, usuarioId, refreshTokenHash: hash, criadaEm: data(1), expiraEm: data(8) },
                { id: outra, usuarioId, refreshTokenHash: hash, criadaEm: data(1), expiraEm: data(8) },
                { id: jaRevogada, usuarioId, refreshTokenHash: hash, criadaEm: data(1), expiraEm: data(8), revogadaEm: data(2) }
            ]
        })

        await repositorio.revogarOutrasDoUsuario(usuarioId, atual, data(4))

        const revogadaEm = async (id: string) => (await prisma.sessao.findUniqueOrThrow({ where: { id } })).revogadaEm
        expect(await revogadaEm(atual)).toBeNull()
        expect(await revogadaEm(outra)).toEqual(data(4))
        expect(await revogadaEm(jaRevogada)).toEqual(data(2))
        await prisma.sessao.deleteMany({ where: { usuarioId } })
    })

    /** Cria uma sessão do usuário de teste, ativa em `data(4)` salvo quando `dados` disser outra coisa. */
    async function criarSessao(dados: { refreshTokenHash?: string; expiraEm?: Date; revogadaEm?: Date } = {}) {
        const id = randomUUID()
        await prisma.sessao.create({ data: { id, usuarioId, refreshTokenHash: hash, criadaEm: data(1), expiraEm: data(8), ...dados } })
        return id
    }
    const buscar = (id: string) => prisma.sessao.findUniqueOrThrow({ where: { id } })

    test('Deve rotacionar o hash somente quando o hash atual conferir e a sessão estiver ativa', async () => {
        const ativa = await criarSessao()
        const revogada = await criarSessao({ revogadaEm: data(2) })
        const expirada = await criarSessao({ expiraEm: data(3) })
        const novoHash = 'b'.repeat(64)

        expect(await repositorio.rotacionar(ativa, usuarioId, 'c'.repeat(64), novoHash, data(4))).toBe(false)
        expect(await repositorio.rotacionar(ativa, randomUUID(), hash, novoHash, data(4))).toBe(false)
        expect(await repositorio.rotacionar(revogada, usuarioId, hash, novoHash, data(4))).toBe(false)
        expect(await repositorio.rotacionar(expirada, usuarioId, hash, novoHash, data(4))).toBe(false)
        expect((await buscar(ativa)).refreshTokenHash).toBe(hash)

        expect(await repositorio.rotacionar(ativa, usuarioId, hash, novoHash, data(4))).toBe(true)
        expect((await buscar(ativa)).refreshTokenHash).toBe(novoHash)
        expect(await repositorio.rotacionar(ativa, usuarioId, hash, 'd'.repeat(64), data(4))).toBe(false)
        await prisma.sessao.deleteMany({ where: { usuarioId } })
    })

    test('Deve aceitar somente uma de duas rotações simultâneas com o mesmo hash', async () => {
        const id = await criarSessao()
        const novos = ['e'.repeat(64), 'f'.repeat(64)]

        const resultados = await Promise.all(novos.map((novoHash) => repositorio.rotacionar(id, usuarioId, hash, novoHash, data(4))))

        expect(resultados.filter(Boolean)).toHaveLength(1)
        expect((await buscar(id)).refreshTokenHash).toBe(novos[resultados.indexOf(true)])
        await prisma.sessao.deleteMany({ where: { usuarioId } })
    })

    test('Deve revogar a sessão somente com o hash atual e uma única vez', async () => {
        const id = await criarSessao()

        expect(await repositorio.revogar(id, usuarioId, 'c'.repeat(64), data(4))).toBe(false)
        expect((await buscar(id)).revogadaEm).toBeNull()
        expect(await repositorio.revogar(id, usuarioId, hash, data(4))).toBe(true)
        expect((await buscar(id)).revogadaEm).toEqual(data(4))
        expect(await repositorio.revogar(id, usuarioId, hash, data(5))).toBe(false)
        expect((await buscar(id)).revogadaEm).toEqual(data(4))
        await prisma.sessao.deleteMany({ where: { usuarioId } })
    })

    test('Deve revogar todas as sessões ativas do usuário sem alterar as já revogadas', async () => {
        const [primeira, segunda] = [await criarSessao(), await criarSessao()]
        const jaRevogada = await criarSessao({ revogadaEm: data(2) })

        await repositorio.revogarTodasDoUsuario(usuarioId, data(4))

        expect((await buscar(primeira)).revogadaEm).toEqual(data(4))
        expect((await buscar(segunda)).revogadaEm).toEqual(data(4))
        expect((await buscar(jaRevogada)).revogadaEm).toEqual(data(2))
        await prisma.sessao.deleteMany({ where: { usuarioId } })
    })
})
