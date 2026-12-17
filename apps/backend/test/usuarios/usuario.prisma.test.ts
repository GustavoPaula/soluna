import { beforeEach, describe, expect, test, vi } from 'vitest'
import { Prisma } from '@soluna/bd/prisma/generated/client'
import { ErroDuplicidade } from '@soluna/modulos/compartilhados/erros/erro-duplicidade'
import { ErroNaoEncontrado } from '@soluna/modulos/compartilhados/erros/erro-nao-encontrado'
import { UsuarioPrisma } from '@/usuarios/usuario.prisma'
import { usuarioTeste } from '@/test/construir-app-teste'

const banco = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn() }))
vi.mock('@soluna/bd/prisma/client', () => ({ prisma: { usuario: banco } }))

/** Erro no formato que o Prisma 7 com o adaptador `pg` lança (conferido contra o PostgreSQL). */
function erroPrisma(code: string, meta: Record<string, unknown>) {
    return new Prisma.PrismaClientKnownRequestError('Erro do banco', { code, clientVersion: 'teste', meta })
}

const violacaoUnica = (indice: string) => erroPrisma('P2002', { modelName: 'Usuario', driverAdapterError: { cause: { kind: 'UniqueConstraintViolation', constraint: { index: indice } } } })

describe('UsuarioPrisma: conversão de erros do banco', () => {
    const repositorio = new UsuarioPrisma()

    beforeEach(() => {
        banco.create.mockReset()
        banco.update.mockReset()
    })

    test('Deve converter e-mail duplicado recusado pelo banco em erro de duplicidade', async () => {
        banco.create.mockRejectedValue(violacaoUnica('usuarios_email_key'))
        banco.update.mockRejectedValue(violacaoUnica('usuarios_email_key'))

        for (const gravar of [() => repositorio.salvar(usuarioTeste), () => repositorio.atualizar(usuarioTeste)]) {
            const resultado = gravar()
            await expect(resultado).rejects.toBeInstanceOf(ErroDuplicidade)
            await expect(resultado).rejects.toMatchObject({ codigo: 'EMAIL_JA_CADASTRADO' })
        }
    })

    test('Deve converter a atualização de usuário inexistente em erro de não encontrado', async () => {
        banco.update.mockRejectedValue(erroPrisma('P2025', { modelName: 'Usuario', operation: 'an update' }))

        const resultado = repositorio.atualizar(usuarioTeste)

        await expect(resultado).rejects.toBeInstanceOf(ErroNaoEncontrado)
        await expect(resultado).rejects.toMatchObject({ codigo: 'USUARIO_NAO_ENCONTRADO' })
    })

    test('Deve repassar sem converter os demais erros do banco', async () => {
        const outraRestricao = violacaoUnica('usuarios_permissao_super_key')
        const falhaConexao = new Error('conexão recusada')
        banco.create.mockRejectedValueOnce(outraRestricao).mockRejectedValueOnce(falhaConexao)

        await expect(repositorio.salvar(usuarioTeste)).rejects.toBe(outraRestricao)
        await expect(repositorio.salvar(usuarioTeste)).rejects.toBe(falhaConexao)
    })
})
