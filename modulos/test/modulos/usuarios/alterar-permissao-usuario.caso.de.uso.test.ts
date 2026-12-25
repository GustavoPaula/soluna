import { describe, expect, test, vi } from 'vitest'
import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import AlterarPermissaoUsuarioCasoDeUso from '@/usuarios/casos-de-uso/alterar-permissao-usuario.caso.de.uso'

describe('AlterarPermissaoUsuarioCasoDeUso', () => {
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        permissao: 'MEMBRO'
    })

    const administrador = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'ADMIN' })

    function preparar(alvo: Usuario = usuario) {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockImplementation(async (id: string) => (id === administrador.id.valor ? administrador : alvo)),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            atualizar: vi.fn().mockResolvedValue(undefined)
        }
        return { repositorio, caso: new AlterarPermissaoUsuarioCasoDeUso(repositorio) }
    }

    test.each([
        { anterior: 'MEMBRO', nova: 'ADMIN' },
        { anterior: 'ADMIN', nova: 'MEMBRO' }
    ])('Deve alterar a permissão de $anterior para $nova em usuário ativo', async ({ anterior, nova }) => {
        const alvo = usuario.clonar({ permissao: anterior })
        const { repositorio, caso } = preparar(alvo)

        await expect(caso.executar({ idUsuario: alvo.id.valor, novaPermissao: nova }, administrador.id.valor)).resolves.toBeUndefined()
        expect(repositorio.buscarPorId).toHaveBeenLastCalledWith(alvo.id.valor)
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: alvo.id, permissao: nova }))
        expect(alvo.permissao).toBe(anterior)
    })

    test('Deve rejeitar alteração quando o usuário não existir', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(administrador).mockResolvedValueOnce(null)

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' }, administrador.id.valor)).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve lançar erro de regra de negócio ao alterar a permissão de um usuário desativado', async () => {
        const { repositorio, caso } = preparar(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        const resultado = caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' }, administrador.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test.each([
        { permissao: '', codigo: Erros.PERMISSAO_USUARIO_VAZIA },
        { permissao: 'OUTRA', codigo: Erros.PERMISSAO_USUARIO_INVALIDA }
    ])('Deve rejeitar a permissão inválida $permissao', async ({ permissao, codigo }) => {
        const { repositorio, caso } = preparar()

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: permissao }, administrador.id.valor)).rejects.toMatchObject({ codigo })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao buscar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na busca')
        repositorio.buscarPorId.mockRejectedValue(erro)

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' }, administrador.id.valor)).rejects.toBe(erro)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao salvar a nova permissão', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao salvar')
        repositorio.atualizar.mockRejectedValue(erro)

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' }, administrador.id.valor)).rejects.toBe(erro)
    })

    test('Deve rejeitar a alteração quando o solicitante não for administrador ativo', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValueOnce(administrador.desativar(new Date('2026-01-01')))

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' }, administrador.id.valor)).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve permitir rebaixar um administrador para membro', async () => {
        const alvo = usuario.alterarPermissao('ADMIN')
        const { repositorio, caso } = preparar(alvo)

        await caso.executar({ idUsuario: alvo.id.valor, novaPermissao: 'MEMBRO' }, administrador.id.valor)
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: alvo.id, permissao: 'MEMBRO' }))
    })

    test('Deve impedir a alteração da permissão do usuário SUPER', async () => {
        const superUsuario = Usuario.criar({ nomeCompleto: 'Administrador Sistema', email: 'admin@admin.com', permissao: 'SUPER' })
        const { repositorio, caso } = preparar(superUsuario)

        for (const novaPermissao of ['ADMIN', 'MEMBRO']) {
            const resultado = caso.executar({ idUsuario: superUsuario.id.valor, novaPermissao }, administrador.id.valor)
            await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
            await expect(resultado).rejects.toMatchObject({ codigo: Erros.SUPER_PROTEGIDO })
        }
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test.each([
        { permissao: 'ADMIN', novaPermissao: 'MEMBRO' },
        { permissao: 'SUPER', novaPermissao: 'ADMIN' }
    ])('Deve impedir que o $permissao altere a própria permissão para $novaPermissao', async ({ permissao, novaPermissao }) => {
        const solicitante = administrador.clonar({ permissao })
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(solicitante)

        const resultado = caso.executar({ idUsuario: solicitante.id.valor, novaPermissao }, solicitante.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.OPERACAO_NA_PROPRIA_CONTA })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })

    test('Deve impedir que a permissão SUPER seja atribuída', async () => {
        const { repositorio, caso } = preparar()

        const resultado = caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'SUPER' }, administrador.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.PERMISSAO_NAO_ATRIBUIVEL })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
    })
})
