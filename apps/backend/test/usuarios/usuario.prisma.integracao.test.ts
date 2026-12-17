import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { ClientePrisma } from '@soluna/bd/prisma/client'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { ErroDuplicidade } from '@soluna/modulos/compartilhados/erros/erro-duplicidade'
import { ErroNaoEncontrado } from '@soluna/modulos/compartilhados/erros/erro-nao-encontrado'
import type { UsuarioPrisma as RepositorioPrisma } from '@/usuarios/usuario.prisma'

describe.skipIf(process.env.TESTAR_POSTGRES !== '1')('Repositório de usuários no PostgreSQL', () => {
    let prisma: ClientePrisma
    let repositorio: RepositorioPrisma
    const ids = [randomUUID(), randomUUID(), randomUUID()].sort()
    const referencia = randomUUID()
    let criadoEm: Date

    beforeAll(async () => {
        const { env } = await import('@/compartilhados/env.js')
        prisma = (await import('@soluna/bd/prisma/client')).criarPrisma(env.DATABASE_URL)
        const { UsuarioPrisma } = await import('@/usuarios/usuario.prisma.js')
        repositorio = new UsuarioPrisma(prisma)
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

    test('Deve recusar com erro de duplicidade o cadastro de e-mail já existente no banco', async () => {
        const duplicado = Usuario.criar({
            nomeCompleto: 'Usuario Duplicado',
            email: `teste-listagem-${referencia}-0@example.com`,
            senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`,
            permissao: 'MEMBRO'
        })

        await expect(repositorio.salvar(duplicado)).rejects.toBeInstanceOf(ErroDuplicidade)
    })

    test('Deve recusar com erro de não encontrado a atualização de usuário inexistente no banco', async () => {
        const inexistente = Usuario.criar({ id: randomUUID(), nomeCompleto: 'Usuario Inexistente', email: `inexistente-${referencia}@example.com`, permissao: 'MEMBRO' })

        await expect(repositorio.atualizar(inexistente)).rejects.toBeInstanceOf(ErroNaoEncontrado)
    })
})
