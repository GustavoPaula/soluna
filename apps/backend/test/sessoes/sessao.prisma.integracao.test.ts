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
        const { env } = await import('@/compartilhados/env')
        prisma = (await import('@soluna/bd/prisma/client')).criarPrisma(env.DATABASE_URL)
        const { SessaoPrisma } = await import('@/sessoes/sessao.prisma')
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
})
