import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import ListarUsuariosCasoDeUso from '@/usuarios/casos-de-uso/listar-usuarios.caso.de.uso'

describe('ListarUsuariosCasoDeUso', () => {
    const administrador = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'ADMIN' })

    function preparar() {
        const repositorio = { salvar: vi.fn(), atualizar: vi.fn(), buscarPorEmail: vi.fn(), buscarPorId: vi.fn().mockResolvedValue(administrador), listar: vi.fn() }
        return { repositorio, caso: new ListarUsuariosCasoDeUso(repositorio) }
    }

    test('Deve retornar lista vazia quando não houver usuários', async () => {
        const { repositorio, caso } = preparar()
        repositorio.listar.mockResolvedValue({ usuarios: [], proximoCursor: null })
        await expect(caso.executar({ limite: 20 }, administrador.id.valor)).resolves.toEqual({ usuarios: [], proximoCursor: null })
        expect(repositorio.listar).toHaveBeenCalledWith({ limite: 20 })
    })

    test('Deve remover as senhas dos usuários retornados e preservar o cursor', async () => {
        const { repositorio, caso } = preparar()
        const usuario = Usuario.criar({ nomeCompleto: 'Maria Silva', email: 'maria@example.com', senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`, permissao: 'MEMBRO' })
        const cursor = { id: usuario.id.valor, criadoEm: new Date('2026-01-01T00:00:00.000Z') }
        repositorio.listar.mockResolvedValue({ usuarios: [usuario], proximoCursor: cursor })
        const resultado = await caso.executar({ limite: 1 }, administrador.id.valor)
        expect(resultado.usuarios[0]?.id.valor).toBe(usuario.id.valor)
        expect(resultado.usuarios[0]?.senha).toBeUndefined()
        expect(resultado.proximoCursor).toEqual(cursor)
    })

    test('Deve rejeitar a listagem quando o solicitante não for administrador ativo', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(administrador.alterarPermissao('MEMBRO'))

        await expect(caso.executar({ limite: 20 }, administrador.id.valor)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.listar).not.toHaveBeenCalled()
    })
})
