import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AlterarSenhaCasoDeUso from '@/usuarios/casos-de-uso/alterar-senha.caso.de.uso'

describe('AlterarSenhaCasoDeUso', () => {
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
        const criptografia = { criptografar: vi.fn().mockResolvedValue(hash), comparar: vi.fn() }
        return { repositorio, criptografia, caso: new AlterarSenhaCasoDeUso(repositorio, criptografia) }
    }

    test('Deve alterar a senha do usuário logado usando o hash gerado', async () => {
        const { repositorio, criptografia, caso } = preparar()
        const resultado = await caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)
        expect(resultado).toBeUndefined()
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(criptografia.criptografar).toHaveBeenCalledExactlyOnceWith('novaSenha123')
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id }))
        expect(repositorio.atualizar.mock.calls[0]?.[0].senha).toBe(hash)
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a alteração quando o usuário não for encontrado', async () => {
        const { repositorio, criptografia, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)
        await expect(caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(criptografia.criptografar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar senha inválida sem gerar hash ou alterar o usuário', async () => {
        const { repositorio, criptografia, caso } = preparar()
        await expect(caso.executar({ novaSenha: '' }, usuario.id.valor)).rejects.toThrow(expect.objectContaining({ codigo: Erros.SENHA_VAZIA }))
        expect(criptografia.criptografar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar hash inválido sem alterar o usuário', async () => {
        const { repositorio, criptografia, caso } = preparar()
        criptografia.criptografar.mockResolvedValue('hash inválido')
        await expect(caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.SENHA_HASH_INVALIDA })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha na consulta do usuário', async () => {
        const { repositorio, criptografia, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)
        await expect(caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)).rejects.toBe(erro)
        expect(criptografia.criptografar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha na criptografia sem alterar o usuário', async () => {
        const { repositorio, criptografia, caso } = preparar()
        const erro = new Error('Falha na criptografia')
        criptografia.criptografar.mockRejectedValue(erro)
        await expect(caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao persistir a senha', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao salvar')
        repositorio.atualizar.mockRejectedValue(erro)
        await expect(caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)).rejects.toBe(erro)
    })

    test('Deve rejeitar a alteração quando o usuário logado estiver desativado', async () => {
        const { repositorio, criptografia, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.desativar(new Date('2026-01-01')))

        await expect(caso.executar({ novaSenha: 'novaSenha123' }, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
        expect(criptografia.criptografar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })
})
