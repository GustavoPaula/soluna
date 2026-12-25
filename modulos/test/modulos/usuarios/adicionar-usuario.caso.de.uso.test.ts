import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroDuplicidade } from '@/compartilhados/erros/erro-duplicidade'
import AdicionarUsuarioCasoDeUso, { type DadosEntrada } from '@/usuarios/casos-de-uso/adicionar-usuario.caso.de.uso'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'

describe('AdicionarUsuarioCasoDeUso', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    const supervisor = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'SUPERVISOR' })
    const dados: DadosEntrada = {
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        senha: 'senha123',
        permissao: 'MEMBRO'
    }

    function preparar() {
        const repositorio = {
            buscarPorEmail: vi.fn().mockResolvedValue(null),
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(supervisor),
            salvar: vi.fn().mockResolvedValue(undefined),
            atualizar: vi.fn()
        }
        const hashSenha = {
            gerar: vi.fn().mockResolvedValue(hash),
            comparar: vi.fn()
        }
        return {
            repositorio,
            hashSenha,
            caso: new AdicionarUsuarioCasoDeUso(repositorio, hashSenha)
        }
    }

    test('Deve persistir um usuário com a senha convertida em hash', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        await caso.executar(dados, supervisor.id.valor)

        expect(repositorio.buscarPorEmail).toHaveBeenCalledWith(dados.email)
        expect(hashSenha.gerar).toHaveBeenCalledWith(dados.senha)
        expect(repositorio.salvar).toHaveBeenCalledOnce()
        const usuario = repositorio.salvar.mock.calls[0]?.[0] as Usuario
        expect(usuario).toBeInstanceOf(Usuario)
        expect(usuario.email).toBe(dados.email)
        expect(usuario.senha).toBe(hash)
    })

    test('Deve retornar o usuário cadastrado, com o mesmo id do persistido e sem a senha', async () => {
        const { repositorio, caso } = preparar()
        const criado = await caso.executar(dados, supervisor.id.valor)

        const persistido = repositorio.salvar.mock.calls[0]?.[0] as Usuario
        expect(criado).toBeInstanceOf(Usuario)
        expect(criado.id.valor).toBe(persistido.id.valor)
        expect(criado.email).toBe(dados.email)
        expect(criado.senha).toBeUndefined()
    })

    test('Deve verificar a duplicidade com o e-mail normalizado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorEmail.mockImplementation(async (email: string) => (email === dados.email ? Usuario.criar({ ...dados, senha: hash }) : null))

        const resultado = caso.executar({ ...dados, email: 'Maria@Example.COM' }, supervisor.id.valor)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.EMAIL_JA_CADASTRADO })
        expect(repositorio.buscarPorEmail).toHaveBeenCalledExactlyOnceWith('maria@example.com')
    })

    test('Deve salvar o e-mail em minúsculas', async () => {
        const { repositorio, caso } = preparar()
        await caso.executar({ ...dados, email: 'Maria@Example.COM' }, supervisor.id.valor)

        const usuario = repositorio.salvar.mock.calls[0]?.[0] as Usuario
        expect(usuario.email).toBe('maria@example.com')
    })

    test('Deve impedir o cadastro de um usuário com a permissão ADMIN', async () => {
        const { repositorio, hashSenha, caso } = preparar()

        const resultado = caso.executar({ ...dados, permissao: 'ADMIN' }, supervisor.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.PERMISSAO_NAO_ATRIBUIVEL })
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve permitir que o usuário ADMIN cadastre usuários', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(supervisor.clonar({ permissao: 'ADMIN' }))

        await caso.executar(dados, supervisor.id.valor)
        expect(repositorio.salvar).toHaveBeenCalledOnce()
    })

    test('Deve cadastrar usuário ativo', async () => {
        const { repositorio, caso } = preparar()
        await caso.executar(dados, supervisor.id.valor)
        const usuario = repositorio.salvar.mock.calls[0]?.[0] as Usuario
        expect(usuario.deletadoEm).toBeNull()
    })

    test('Deve rejeitar um e-mail já cadastrado sem gerar hash ou salvar', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorEmail.mockResolvedValue(Usuario.criar({ ...dados, senha: hash }))

        const resultado = caso.executar(dados, supervisor.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroDuplicidade)
        await expect(resultado).rejects.toMatchObject({
            codigo: Erros.EMAIL_JA_CADASTRADO
        })
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar senha inválida antes de consultar o repositório ou gerar hash', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        await expect(caso.executar({ ...dados, senha: '' }, supervisor.id.valor)).rejects.toThrow(expect.objectContaining({ codigo: Erros.SENHA_VAZIA }))
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar dados inválidos da entidade sem salvar o usuário', async () => {
        const { repositorio, caso } = preparar()
        for (const entrada of [
            { ...dados, nomeCompleto: '' },
            { ...dados, email: '' },
            { ...dados, permissao: '' }
        ]) {
            await expect(caso.executar(entrada, supervisor.id.valor)).rejects.toThrow()
        }
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve aceitar uma senha com exatamente 72 bytes em UTF-8', async () => {
        const { hashSenha, caso } = preparar()
        const senha = '😀'.repeat(18)
        await caso.executar({ ...dados, senha }, supervisor.id.valor)
        expect(hashSenha.gerar).toHaveBeenCalledWith(senha)
    })

    test('Deve rejeitar senha com mais de 72 bytes antes de gerar hash', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        await expect(caso.executar({ ...dados, senha: '😀'.repeat(19) }, supervisor.id.valor)).rejects.toThrow(expect.objectContaining({ codigo: Erros.SENHA_EXCEDE_LIMITE_BCRYPT }))
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar hash inválido retornado pelo provedor sem salvar', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        hashSenha.gerar.mockResolvedValue('hash inválido')
        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toMatchObject({
            codigo: Erros.SENHA_HASH_INVALIDA
        })
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar o cadastro quando o solicitante não for supervisor ativo', async () => {
        const { repositorio, hashSenha, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(supervisor.alterarPermissao('MEMBRO'))

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(hashSenha.gerar).not.toHaveBeenCalled()
        expect(repositorio.salvar).not.toHaveBeenCalled()
    })
})
