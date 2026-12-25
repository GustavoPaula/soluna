import { describe, expect, test, vi } from 'vitest'
import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import DesativarUsuarioCasoDeUso from '@/usuarios/casos-de-uso/desativar-usuario.caso.de.uso'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DesativarUsuarioCasoDeUso', () => {
    const usuario = Usuario.criar({ nomeCompleto: 'Maria Silva', email: 'maria@example.com', permissao: 'MEMBRO' })
    const supervisor = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'SUPERVISOR' })
    const dados = { idUsuario: usuario.id.valor }

    function preparar() {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockImplementation(async (id: string) => (id === supervisor.id.valor ? supervisor : usuario)),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            atualizar: vi.fn().mockResolvedValue(undefined)
        }
        const sessoes = { criar: vi.fn(), buscarAtiva: vi.fn(), rotacionar: vi.fn(), revogar: vi.fn(), revogarTodasDoUsuario: vi.fn().mockResolvedValue(undefined), revogarOutrasDoUsuario: vi.fn(), removerEncerradas: vi.fn() }
        return { repositorio, sessoes, caso: new DesativarUsuarioCasoDeUso(repositorio, sessoes) }
    }

    test('Deve registrar a data ao desativar um usuário ativo', async () => {
        const { repositorio, caso } = preparar()
        const antes = Date.now()
        await caso.executar(dados, supervisor.id.valor)
        const depois = Date.now()

        expect(repositorio.buscarPorId).toHaveBeenNthCalledWith(1, supervisor.id.valor)
        expect(repositorio.buscarPorId).toHaveBeenNthCalledWith(2, usuario.id.valor)
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id }))
        const data = (repositorio.atualizar.mock.calls[0]![0] as Usuario).deletadoEm!
        expect(data.getTime()).toBeGreaterThanOrEqual(antes)
        expect(data.getTime()).toBeLessThanOrEqual(depois)
    })

    test('Deve preservar a data do usuário já desativado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(supervisor).mockResolvedValueOnce(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar(dados, supervisor.id.valor)).resolves.toBeUndefined()
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a desativação de usuário inexistente', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(supervisor).mockResolvedValueOnce(null)

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao consultar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na consulta')
        repositorio.buscarPorId.mockRejectedValue(erro)

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao registrar a desativação', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao desativar')
        repositorio.atualizar.mockRejectedValue(erro)

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toBe(erro)
    })

    test('Deve impedir que um membro desative outro usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(supervisor.clonar({ permissao: 'MEMBRO' }))

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(supervisor.id.valor)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve impedir que um supervisor desativado desative outro usuário', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(supervisor.clonar({ deletadoEm: new Date('2026-01-01') }))

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve impedir a desativação quando o solicitante não existir', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(null)

        await expect(caso.executar(dados, supervisor.id.valor)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve impedir que um supervisor desative o usuário ADMIN', async () => {
        const admin = Usuario.criar({ nomeCompleto: 'Administrador Sistema', email: 'admin@admin.com', permissao: 'ADMIN' })
        const { repositorio, sessoes, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(supervisor).mockResolvedValueOnce(admin)

        const resultado = caso.executar({ idUsuario: admin.id.valor }, supervisor.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.ADMIN_PROTEGIDO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        expect(sessoes.revogarTodasDoUsuario).not.toHaveBeenCalled()
    })

    test.each([
        { permissao: 'SUPERVISOR' },
        { permissao: 'ADMIN' }
    ])('Deve impedir que o $permissao desative a própria conta', async ({ permissao }) => {
        const solicitante = supervisor.clonar({ permissao })
        const { repositorio, sessoes, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(solicitante)

        const resultado = caso.executar({ idUsuario: solicitante.id.valor }, solicitante.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.OPERACAO_NA_PROPRIA_CONTA })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        expect(sessoes.revogarTodasDoUsuario).not.toHaveBeenCalled()
    })

    test('Deve revogar as sessões do usuário desativado', async () => {
        const { repositorio, sessoes, caso } = preparar()

        await caso.executar(dados, supervisor.id.valor)

        const desativado = repositorio.atualizar.mock.calls[0]![0] as Usuario
        expect(sessoes.revogarTodasDoUsuario).toHaveBeenCalledExactlyOnceWith(usuario.id.valor, desativado.deletadoEm)
    })

    test('Deve manter as sessões quando o usuário já estiver desativado', async () => {
        const { repositorio, sessoes, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(supervisor).mockResolvedValueOnce(usuario.desativar(new Date('2026-01-01')))

        await caso.executar(dados, supervisor.id.valor)
        expect(sessoes.revogarTodasDoUsuario).not.toHaveBeenCalled()
    })
})
