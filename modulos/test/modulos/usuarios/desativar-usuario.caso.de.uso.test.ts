import { describe, expect, test, vi } from 'vitest'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import DesativarUsuarioCasoDeUso from '@/usuarios/casos-de-uso/desativar-usuario.caso.de.uso'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DesativarUsuarioCasoDeUso', () => {
    const usuario = Usuario.criar({ nomeCompleto: 'Maria Silva', email: 'maria@example.com', permissao: 'MEMBRO' })
    const administrador = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'ADMIN' })
    const dados = { idUsuario: usuario.id.valor, idSolicitante: administrador.id.valor }

    function preparar() {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockImplementation(async (id: string) => (id === administrador.id.valor ? administrador : usuario)),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            alterarPropriedades: vi.fn(),
            desativarUsuario: vi.fn().mockResolvedValue(undefined)
        }
        return { repositorio, caso: new DesativarUsuarioCasoDeUso(repositorio) }
    }

    test('Deve registrar a data ao desativar um usuário ativo', async () => {
        const { repositorio, caso } = preparar()
        const antes = Date.now()
        await caso.executar(dados)
        const depois = Date.now()

        expect(repositorio.buscarPorId).toHaveBeenNthCalledWith(1, administrador.id.valor)
        expect(repositorio.buscarPorId).toHaveBeenNthCalledWith(2, usuario.id.valor)
        expect(repositorio.desativarUsuario).toHaveBeenCalledExactlyOnceWith(usuario.id.valor, expect.any(Date))
        const data = repositorio.desativarUsuario.mock.calls[0]![1] as Date
        expect(data.getTime()).toBeGreaterThanOrEqual(antes)
        expect(data.getTime()).toBeLessThanOrEqual(depois)
    })

    test('Deve preservar a data do usuário já desativado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(administrador).mockResolvedValueOnce(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar(dados)).resolves.toBeUndefined()
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a desativação de usuário inexistente', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(administrador).mockResolvedValueOnce(null)

        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao consultar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)

        await expect(caso.executar(dados)).rejects.toBe(erro)
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao registrar a desativação', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao desativar')
        repositorio.desativarUsuario.mockRejectedValue(erro)

        await expect(caso.executar(dados)).rejects.toBe(erro)
    })

    test('Deve impedir que um membro desative outro usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(administrador.clonar({ permissao: 'MEMBRO' }))

        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(administrador.id.valor)
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve impedir que um administrador desativado desative outro usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(administrador.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve impedir a desativação quando o solicitante não existir', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(null)

        await expect(caso.executar(dados)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })
})
