import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AlterarSenhaCasoDeUso from '@/usuarios/casos-de-uso/alterar-senha.caso.de.uso'

describe('AlterarSenhaCasoDeUso', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    const agora = new Date('2026-03-01T12:00:00Z')
    const dados = { senhaAtual: 'senhaAtual123', novaSenha: 'novaSenha123', sessaoAtualId: 'sessao-atual', agora }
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
        const hashSenha = { gerar: vi.fn().mockResolvedValue(hash), comparar: vi.fn().mockResolvedValue(true) }
        const sessoes = { criar: vi.fn(), buscarAtiva: vi.fn(), rotacionar: vi.fn(), revogar: vi.fn(), revogarTodasDoUsuario: vi.fn(), revogarOutrasDoUsuario: vi.fn().mockResolvedValue(undefined), removerEncerradas: vi.fn() }
        return { repositorio, hashSenha, sessoes, caso: new AlterarSenhaCasoDeUso(repositorio, hashSenha, sessoes) }
    }

    test('Deve alterar a senha do usuário logado usando o hash gerado', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        const resultado = await caso.executar(dados, usuario.id.valor)
        expect(resultado).toBeUndefined()
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(hashSenha.gerar).toHaveBeenCalledExactlyOnceWith('novaSenha123')
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id }))
        expect(repositorio.atualizar.mock.calls[0]?.[0].senha).toBe(hash)
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve revogar as outras sessões do usuário e manter a sessão atual ao alterar a senha', async () => {
        const { repositorio, sessoes, caso } = preparar()
        await caso.executar(dados, usuario.id.valor)
        expect(sessoes.revogarOutrasDoUsuario).toHaveBeenCalledExactlyOnceWith(usuario.id.valor, 'sessao-atual', agora)
        expect(sessoes.revogarTodasDoUsuario).not.toHaveBeenCalled()
        expect(repositorio.atualizar.mock.invocationCallOrder[0]).toBeLessThan(sessoes.revogarOutrasDoUsuario.mock.invocationCallOrder[0]!)
    })

    test('Deve rejeitar a alteração de senha com a senha atual incorreta', async () => {
        const { repositorio, hashSenha, sessoes, caso } = preparar()
        hashSenha.comparar.mockResolvedValue(false)
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.SENHA_ATUAL_INCORRETA })
        expect(hashSenha.comparar).toHaveBeenCalledExactlyOnceWith('senhaAtual123', hash)
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        expect(sessoes.revogarOutrasDoUsuario).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a alteração de senha quando o usuário não tiver senha cadastrada', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.semSenha())
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.SENHA_ATUAL_INCORRETA })
        expect(hashSenha.comparar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a alteração quando o usuário não for encontrado', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar senha inválida sem gerar hash ou alterar o usuário', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        await expect(caso.executar({ ...dados, novaSenha: '' }, usuario.id.valor)).rejects.toThrow(expect.objectContaining({ codigo: Erros.SENHA_VAZIA }))
        expect(hashSenha.comparar).not.toHaveBeenCalled()
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar hash inválido sem alterar o usuário', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        hashSenha.gerar.mockResolvedValue('hash inválido')
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.SENHA_HASH_INVALIDA })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha na consulta do usuário', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toBe(erro)
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao gerar o hash sem alterar o usuário', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        const erro = new Error('Falha ao gerar o hash')
        hashSenha.gerar.mockRejectedValue(erro)
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao persistir a senha sem revogar as sessões', async () => {
        const { repositorio, sessoes, caso } = preparar()
        const erro = new Error('Falha ao salvar')
        repositorio.atualizar.mockRejectedValue(erro)
        await expect(caso.executar(dados, usuario.id.valor)).rejects.toBe(erro)
        expect(sessoes.revogarOutrasDoUsuario).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a alteração quando o usuário logado estiver desativado', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.desativar(new Date('2026-01-01')))

        await expect(caso.executar(dados, usuario.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })
})
