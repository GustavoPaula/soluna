import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import BuscarPerfilUsuarioCasoDeUso from '@/usuarios/casos-de-uso/buscar-perfil-usuario.caso.de.uso'

describe('BuscarPerfilUsuarioCasoDeUso', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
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
            desativarUsuario: vi.fn(),
            alterarPropriedades: vi.fn()
        }
        return { repositorio, caso: new BuscarPerfilUsuarioCasoDeUso(repositorio) }
    }

    test('Deve buscar o usuário pelo ID informado e retornar seu perfil sem senha', async () => {
        const { repositorio, caso } = preparar()
        const resultado = await caso.executar(usuario.id.valor)

        expect(repositorio.buscarPorId).toHaveBeenCalledExactlyOnceWith(usuario.id.valor)
        expect(resultado).toBeInstanceOf(Usuario)
        expect(resultado.paraJSON()).toEqual(usuario.paraJSON())
        expect(resultado.senha).toBeUndefined()
        expect(usuario.senha).toBe(hash)
    })

    test('Deve lançar erro quando o usuário não for encontrado', async () => {
        const { repositorio, caso } = preparar()
        repositorio.buscarPorId.mockResolvedValue(null)
        const resultado = caso.executar(usuario.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroNaoEncontrado)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
    })

    test('Deve propagar falhas da consulta ao repositório', async () => {
        const { repositorio, caso } = preparar()
        const erro = new Error('Falha no repositório')
        repositorio.buscarPorId.mockRejectedValue(erro)
        await expect(caso.executar(usuario.id.valor)).rejects.toBe(erro)
    })
})
