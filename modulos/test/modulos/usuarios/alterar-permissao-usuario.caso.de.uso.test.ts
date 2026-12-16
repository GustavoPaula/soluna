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

    function preparar(alvo: Usuario = usuario) {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(alvo),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            alterarPropriedades: vi.fn().mockResolvedValue(undefined),
            desativarUsuario: vi.fn()
        }
        return { repositorio, caso: new AlterarPermissaoUsuarioCasoDeUso(repositorio) }
    }

    test.each([
        { anterior: 'MEMBRO', nova: 'ADMIN' },
        { anterior: 'ADMIN', nova: 'MEMBRO' }
    ])('Deve alterar a permissão de $anterior para $nova em usuário ativo', async ({ anterior, nova }) => {
        const alvo = usuario.clonar({ permissao: anterior })
        const { repositorio, caso } = preparar(alvo)

        await expect(caso.executar({ idUsuario: alvo.id.valor, novaPermissao: nova })).resolves.toBeUndefined()
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(alvo.id.valor)
        expect(repositorio.alterarPropriedades).toHaveBeenCalledExactlyOnceWith(alvo.id.valor, { permissao: nova })
        expect(alvo.permissao).toBe(anterior)
    })

    test('Deve rejeitar alteração quando o usuário não existir', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' })).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
        expect(repositorio.alterarPropriedades).not.toHaveBeenCalled()
    })

    test('Deve lançar erro de regra de negócio ao alterar a permissão de um usuário desativado', async () => {
        const { repositorio, caso } = preparar(usuario.clonar({ deletadoEm: new Date('2026-01-01') }))

        const resultado = caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' })
        await expect(resultado).rejects.toBeInstanceOf(ErroRegraNegocio)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
        expect(repositorio.alterarPropriedades).not.toHaveBeenCalled()
    })

    test.each([
        { permissao: '', codigo: Erros.PERMISSAO_USUARIO_VAZIA },
        { permissao: 'OUTRA', codigo: Erros.PERMISSAO_USUARIO_INVALIDA }
    ])('Deve rejeitar a permissão inválida $permissao', async ({ permissao, codigo }) => {
        const { repositorio, caso } = preparar()

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: permissao })).rejects.toMatchObject({ codigo })
        expect(repositorio.alterarPropriedades).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao buscar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha na busca')
        repositorio.buscarPorId.mockRejectedValue(erro)

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' })).rejects.toBe(erro)
        expect(repositorio.alterarPropriedades).not.toHaveBeenCalled()
    })

    test('Deve propagar falha ao salvar a nova permissão', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha ao salvar')
        repositorio.alterarPropriedades.mockRejectedValue(erro)

        await expect(caso.executar({ idUsuario: usuario.id.valor, novaPermissao: 'ADMIN' })).rejects.toBe(erro)
    })
})
