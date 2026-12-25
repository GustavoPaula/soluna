import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import ValidarSessaoUsuarioCasoDeUso from '@/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'

describe('ValidarSessaoUsuarioCasoDeUso', () => {
    const usuario = Usuario.criar({
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        permissao: 'SUPERVISOR',
        senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    })

    function preparar() {
        const repositorio = {
            listar: vi.fn(),
            buscarPorId: vi.fn().mockResolvedValue(usuario),
            buscarPorEmail: vi.fn(),
            salvar: vi.fn(),
            atualizar: vi.fn(),
        }
        return { repositorio, caso: new ValidarSessaoUsuarioCasoDeUso(repositorio) }
    }

    test('Deve retornar o usuário ativo sem a senha', async () => {
        const { repositorio, caso } = preparar()
        const resultado = await caso.executar({ idUsuario: usuario.id.valor })
        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(resultado.paraJSON()).toEqual(usuario.paraJSON())
        expect(resultado.senha).toBeUndefined()
        expect(usuario.senha).toBeDefined()
    })

    test('Deve rejeitar sessão de usuário inexistente', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)
        await expect(caso.executar({ idUsuario: usuario.id.valor })).rejects.toMatchObject({ codigo: Erros.SESSAO_INVALIDA })
    })

    test('Deve rejeitar sessão de usuário desativado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ deletadoEm: new Date() }))
        await expect(caso.executar({ idUsuario: usuario.id.valor })).rejects.toMatchObject({ codigo: Erros.SESSAO_INVALIDA })
    })

    test('Deve propagar falha ao consultar o usuário', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha no repositório')
        repositorio.buscarPorId.mockRejectedValue(erro)
        await expect(caso.executar({ idUsuario: usuario.id.valor })).rejects.toBe(erro)
    })
})
