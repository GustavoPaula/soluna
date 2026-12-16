import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AlterarEmailCasoDeUso from '@/usuarios/casos-de-uso/alterar-email.caso.de.uso'

describe('AlterarEmailCasoDeUso', () => {
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        permissao: 'MEMBRO'
    })

    function preparar() {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(usuario),
            buscarPorEmail: vi.fn().mockResolvedValue(null),
            salvar: vi.fn(),
            atualizar: vi.fn().mockResolvedValue(undefined),
        }
        return { repositorio, caso: new AlterarEmailCasoDeUso(repositorio) }
    }

    test('Deve alterar o e-mail do usuário', async () => {
        const { repositorio, caso } = preparar()
        const resultado = await caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)

        expect(resultado).toBeUndefined()
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(repositorio.buscarPorEmail).toHaveBeenCalledExactlyOnceWith('novo@example.com')
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id, email: 'novo@example.com' }))
        expect(repositorio.salvar).not.toHaveBeenCalled()
        expect(usuario.email).toBe('maria@example.com')
    })

    test('Deve rejeitar e-mail cadastrado para outro usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(
            Usuario.criar({
                nomeCompleto: 'Mariana Silva',
                email: 'ana@example.com',
                permissao: 'MEMBRO'
            })
        )

        await expect(caso.executar({ novoEmail: 'ana@example.com' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.EMAIL_JA_CADASTRADO })
        expect(repositorio.buscarPorEmail).toHaveBeenCalledExactlyOnceWith('ana@example.com')
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve permitir manter o e-mail do próprio usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario)

        await expect(caso.executar({ novoEmail: usuario.email }, usuario.id.valor)).resolves.toBeUndefined()
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve permitir o endereço quando a consulta retornar o próprio usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario)

        await caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)

        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id, email: 'novo@example.com' }))
    })

    test('Deve propagar falha ao consultar o e-mail', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na consulta do e-mail')
        repositorio.buscarPorEmail.mockRejectedValue(erro)

        await expect(caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a alteração quando o usuário logado não for encontrado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)
        await expect(caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar um e-mail inválido sem alterar o usuário', async () => {
        const { repositorio, caso } = preparar()
        await expect(caso.executar({ novoEmail: 'invalido' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.EMAIL_INVALIDO })
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao consultar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)
        await expect(caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao alterar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao salvar')
        repositorio.atualizar.mockRejectedValue(erro)
        await expect(caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)).rejects.toBe(erro)
    })

    test('Deve rejeitar a alteração quando o usuário logado estiver desativado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.desativar(new Date('2026-01-01')))

        await expect(caso.executar({ novoEmail: 'novo@example.com' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })
})
