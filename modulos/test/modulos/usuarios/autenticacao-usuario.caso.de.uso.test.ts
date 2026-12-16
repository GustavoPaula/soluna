import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AutenticacaoUsuarioCasoDeUso from '@/usuarios/casos-de-uso/autenticacao-usuario.caso.de.uso'

describe('AutenticacaoUsuarioCasoDeUso', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    const dados = { email: 'maria@example.com', senha: 'senha123' }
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
            desativarUsuario: vi.fn(),
            alterarPropriedades: vi.fn()
        }
        const criptografia = { comparar: vi.fn().mockResolvedValue(true), criptografar: vi.fn() }
        return { repositorio, criptografia, caso: new AutenticacaoUsuarioCasoDeUso(repositorio, criptografia) }
    }

    test('Deve retornar o usuário sem senha após comparar as credenciais', async () => {
        const { repositorio, criptografia, caso } = preparar()
        const resultado = await caso.executar(dados)

        expect(repositorio.buscarPorEmail).toHaveBeenCalledWith(dados.email)
        expect(criptografia.comparar).toHaveBeenCalledWith(dados.senha, hash)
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

    test('Deve rejeitar credenciais quando o usuário não existir sem comparar senha', async () => {
        const { repositorio, criptografia, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(null)
        const resultado = caso.executar(dados)
        await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutenticado)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(criptografia.comparar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar credenciais quando o usuário não tiver senha sem compará-la', async () => {
        const { repositorio, criptografia, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.semSenha())
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(criptografia.comparar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar credenciais quando a senha estiver incorreta', async () => {
        const { criptografia, caso } = preparar()
        criptografia.comparar.mockResolvedValue(false)
        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(criptografia.comparar).toHaveBeenCalledWith(dados.senha, hash)
    })

    test('Deve rejeitar usuário desativado sem comparar a senha', async () => {
        const { repositorio, criptografia, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.CREDENCIAIS_INVALIDAS })
        expect(criptografia.comparar).not.toHaveBeenCalled()
    })

    test('Deve propagar falhas do provedor de comparação', async () => {
        const { criptografia, caso } = preparar()
        const erro = new Error('Falha no provedor')
        criptografia.comparar.mockRejectedValue(erro)
        await expect(caso.executar(dados)).rejects.toBe(erro)
    })
})
