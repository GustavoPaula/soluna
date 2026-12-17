import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AutenticacaoUsuarioCasoDeUso from '@/usuarios/casos-de-uso/autenticacao-usuario.caso.de.uso'

describe('AutenticacaoUsuarioCasoDeUso', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    const dados = { email: 'maria@example.com', senha: 'senha123' }
    const hashFicticio = `$2b$12$${'b'.repeat(21)}.${'b'.repeat(30)}.`
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: dados.email,
        senha: hash,
        permissao: 'MEMBRO'
    })

    function preparar() {
        const repositorio = {
            buscarPorEmail: vi.fn().mockResolvedValue(usuario),
            listar: vi.fn(),
            buscarPorId: vi.fn(),
            salvar: vi.fn(),
            atualizar: vi.fn()
        }
        const hashSenha = { comparar: vi.fn().mockResolvedValue(true), gerar: vi.fn().mockResolvedValue(hashFicticio) }
        return { repositorio, hashSenha, caso: new AutenticacaoUsuarioCasoDeUso(repositorio, hashSenha) }
    }

    test('Deve retornar o usuário sem senha após comparar as credenciais', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        const resultado = await caso.executar(dados)

        expect(repositorio.buscarPorEmail).toHaveBeenCalledWith(dados.email)
        expect(hashSenha.comparar).toHaveBeenCalledWith(dados.senha, hash)
        expect(resultado).toBeInstanceOf(Usuario)
        expect(resultado.paraJSON()).toEqual(usuario.paraJSON())
        expect(resultado.senha).toBeUndefined()
        expect(usuario.senha).toBe(hash)
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve autenticar o usuário quando o e-mail é informado com outra capitalização', async () => {
        const { repositorio, caso } = preparar()
        const resultado = await caso.executar({ ...dados, email: `  ${dados.email.toUpperCase()} ` })

        expect(repositorio.buscarPorEmail).toHaveBeenCalledWith(dados.email)
        expect(resultado.paraJSON()).toEqual(usuario.paraJSON())
    })

    test('Deve comparar a senha com um hash fictício quando o e-mail não estiver cadastrado', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(null)
        const resultado = caso.executar(dados)
        await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutenticado)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(hashSenha.comparar).toHaveBeenCalledExactlyOnceWith(dados.senha, hashFicticio)
    })

    test('Deve rejeitar credenciais quando o usuário não tiver senha, comparando com o hash fictício', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.semSenha())
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(hashSenha.comparar).toHaveBeenCalledExactlyOnceWith(dados.senha, hashFicticio)
    })

    test('Deve gerar o hash fictício uma única vez e reutilizá-lo', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(null)
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(hashSenha.gerar).toHaveBeenCalledOnce()
        expect(hashSenha.comparar).toHaveBeenCalledTimes(2)
    })

    test('Deve tentar gerar o hash fictício de novo quando a primeira geração falhar', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        const erro = new Error('Falha ao gerar o hash')
        repositorio.buscarPorEmail.mockResolvedValue(null)
        hashSenha.gerar.mockRejectedValueOnce(erro)
        await expect(caso.executar(dados)).rejects.toBe(erro)
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(hashSenha.gerar).toHaveBeenCalledTimes(2)
    })

    test('Deve rejeitar credenciais quando o e-mail não estiver cadastrado, mesmo que a comparação confira', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(null)
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
    })

    test('Deve rejeitar credenciais quando a senha estiver incorreta', async () => {
        const { hashSenha, caso } = preparar()
        hashSenha.comparar.mockResolvedValue(false)
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(hashSenha.comparar).toHaveBeenCalledWith(dados.senha, hash)
    })

    test('Deve rejeitar usuário desativado sem comparar com a senha dele', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(hashSenha.comparar).toHaveBeenCalledExactlyOnceWith(dados.senha, hashFicticio)
    })

    test('Deve propagar falhas do provedor de comparação', async () => {
        const { hashSenha, caso } = preparar()
        const erro = new Error('Falha no provedor')
        hashSenha.comparar.mockRejectedValue(erro)
        await expect(caso.executar(dados)).rejects.toBe(erro)
    })
})
