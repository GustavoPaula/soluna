import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { prisma as clientePrisma } from '@soluna/bd/prisma/client'
import type { UsuarioPrisma as RepositorioPrisma } from '@/autenticacao/usuario.prisma'

describe.skipIf(process.env.TESTAR_POSTGRES !== '1')('Listagem de usuários no PostgreSQL', () => {
    let prisma: typeof clientePrisma
    let repositorio: RepositorioPrisma
    const ids = [randomUUID(), randomUUID(), randomUUID()].sort()
    const referencia = randomUUID()
    let criadoEm: Date

    beforeAll(async () => {
        prisma = (await import('@soluna/bd/prisma/client')).prisma
        const { UsuarioPrisma } = await import('@/autenticacao/usuario.prisma')
        repositorio = new UsuarioPrisma()
        const maiorData = await prisma.usuario.aggregate({ _max: { criadoEm: true } })
        criadoEm = new Date(Math.max(Date.now(), maiorData._max.criadoEm?.getTime() ?? 0) + 10000)
        await prisma.usuario.createMany({
            data: ids.map((id, indice) => ({
                id,
                nomeCompleto: 'Usuario Teste',
                email: `teste-listagem-${referencia}-${indice}@example.com`,
                senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`,
                permissao: 'MEMBRO',
                criadoEm
            }))
        })
    })

    afterAll(async () => {
        if (prisma) {
            await prisma.usuario.deleteMany({ where: { id: { in: ids } } })
            await prisma.$disconnect()
        }
    })

    test('Deve paginar usuários com a mesma data pela ordem do identificador', async () => {
        const anterior = new Date(criadoEm.getTime() - 1)
        const primeira = await repositorio.listar({ limite: 2, cursor: { criadoEm: anterior, id: ids[0]! } })
        expect(primeira.usuarios.map((usuario) => usuario.id.valor)).toEqual(ids.slice(0, 2))
        expect(primeira.usuarios.every((usuario) => usuario.senha === undefined)).toBe(true)
        expect(primeira.proximoCursor).toEqual({ criadoEm, id: ids[1] })
        const ultima = await repositorio.listar({ limite: 2, cursor: primeira.proximoCursor! })
        expect(ultima.usuarios.map((usuario) => usuario.id.valor)).toEqual(ids.slice(2))
        expect(ultima.proximoCursor).toBeNull()
    })

    test('Deve continuar após o cursor mesmo quando seu usuário for desativado', async () => {
        await prisma.usuario.update({ where: { id: ids[1]! }, data: { deletadoEm: new Date() } })
        const resultado = await repositorio.listar({ limite: 2, cursor: { criadoEm, id: ids[1]! } })
        expect(resultado.usuarios.map((usuario) => usuario.id.valor)).toEqual(ids.slice(2))
        expect(resultado.proximoCursor).toBeNull()
    })

    test('Deve excluir usuários desativados da listagem', async () => {
        const resultado = await repositorio.listar({ limite: 10, cursor: { criadoEm: new Date(criadoEm.getTime() - 1), id: ids[0]! } })
        expect(resultado.usuarios.map((usuario) => usuario.id.valor)).toEqual([ids[0], ids[2]])
    })
})
