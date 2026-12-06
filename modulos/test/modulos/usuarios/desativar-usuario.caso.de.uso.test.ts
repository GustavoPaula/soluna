import { describe, expect, test, vi } from 'vitest'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import DesativarUsuarioCasoDeUso from '@/usuarios/casos-de-uso/desativar-usuario.caso.de.uso'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DesativarUsuarioCasoDeUso', () => {
    const usuario = Usuario.criar({ nomeCompleto: 'Maria Silva', email: 'maria@example.com', permissao: 'MEMBRO' })

    function preparar() {
        const repositorio = {
            buscarPorId: vi.fn().mockResolvedValue(usuario),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            alterarPropriedades: vi.fn(),
            desativarUsuario: vi.fn().mockResolvedValue(undefined),}
        return { repositorio, caso: new DesativarUsuarioCasoDeUso(repositorio) }
    }

    test('Deve registrar a data ao desativar um usuário ativo', async () => {
        const { repositorio, caso } = preparar()
        const antes = Date.now()
        await caso.executar({ idUsuario: usuario.id.valor })
        const depois = Date.now()

        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(repositorio.desativarUsuario).toHaveBeenCalledExactlyOnceWith(usuario.id.valor, expect.any(Date))
        const data = repositorio.desativarUsuario.mock.calls[0]![1] as Date
        expect(data.getTime()).toBeGreaterThanOrEqual(antes)
        expect(data.getTime()).toBeLessThanOrEqual(depois)
    })

    test('Deve preservar a data do usuário já desativado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar({ idUsuario: usuario.id.valor })).resolves.toBeUndefined()
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a desativação de usuário inexistente', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)

        await expect(caso.executar({ idUsuario: usuario.id.valor })).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao consultar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)

        await expect(caso.executar({ idUsuario: usuario.id.valor })).rejects.toBe(erro)
        expect(repositorio.desativarUsuario).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao registrar a desativação', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao desativar')
        repositorio.desativarUsuario.mockRejectedValue(erro)

        await expect(caso.executar({ idUsuario: usuario.id.valor })).rejects.toBe(erro)
    })
})
