import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AlterarNomeCompletoCasoDeUso from '@/usuarios/casos-de-uso/alterar-nome-completo.caso.de.uso'

describe('AlterarNomeCompletoCasoDeUso', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        senha: hash,
        permissao: 'MEMBRO'
    })

    function preparar() {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(usuario),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            atualizar: vi.fn().mockResolvedValue(undefined)
        }
        return { repositorio, caso: new AlterarNomeCompletoCasoDeUso(repositorio) }
    }

    test('Deve alterar somente o nome do usuário logado', async () => {
        const { repositorio, caso } = preparar()
        const resultado = await caso.executar({ novoNomeCompleto: 'Maria Oliveira' }, usuario.id.valor)

        expect(resultado).toBeUndefined()
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id, nomeCompleto: 'Maria Oliveira' }))
        expect(repositorio.salvar).not.toHaveBeenCalled()
        expect(usuario.nomeCompleto).toBe('Maria Silva')
    })

    test('Deve rejeitar a alteração quando o usuário logado não for encontrado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)
        await expect(caso.executar({ novoNomeCompleto: 'Maria Oliveira' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar um nome vazio sem alterar o usuário', async () => {
        const { repositorio, caso } = preparar()
        await expect(caso.executar({ novoNomeCompleto: '' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.NOME_VAZIO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao consultar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)
        await expect(caso.executar({ novoNomeCompleto: 'Maria Oliveira' }, usuario.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao alterar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao salvar')
        repositorio.atualizar.mockRejectedValue(erro)
        await expect(caso.executar({ novoNomeCompleto: 'Maria Oliveira' }, usuario.id.valor)).rejects.toBe(erro)
    })

    test('Deve rejeitar a alteração quando o usuário logado estiver desativado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.desativar(new Date('2026-01-01')))

        await expect(caso.executar({ novoNomeCompleto: 'Maria Oliveira' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })
})
