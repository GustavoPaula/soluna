import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { buscarUsuarioAtivo, exigirAdministrador, impedirRemocaoUltimoAdministrador } from '@/usuarios/casos-de-uso/verificacoes-usuario'

describe('Verificações de usuário', () => {
    const membro = Usuario.criar({ nomeCompleto: 'Maria Silva', email: 'maria@example.com', permissao: 'MEMBRO' })
    const administrador = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'ADMIN' })
    const desativadoEm = new Date('2026-01-01')

    function repositorio(usuario: Usuario | null) {
        return { salvar: vi.fn(), atualizar: vi.fn(), buscarPorEmail: vi.fn(), listar: vi.fn(), buscarPorId: vi.fn().mockResolvedValue(usuario), contarAdministradoresAtivos: vi.fn().mockResolvedValue(1) }
    }

    test('Deve retornar o usuário logado quando ele existir e estiver ativo', async () => {
        await expect(buscarUsuarioAtivo(repositorio(membro), membro.id.valor)).resolves.toBe(membro)
    })

    test('Deve rejeitar o usuário logado inexistente', async () => {
        const resultado = buscarUsuarioAtivo(repositorio(null), membro.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroNaoEncontrado)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.USUARIO_NAO_ENCONTRADO })
    })

    test('Deve rejeitar o usuário logado desativado', async () => {
        const resultado = buscarUsuarioAtivo(repositorio(membro.desativar(desativadoEm)), membro.id.valor)
        await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutenticado)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.USUARIO_DESATIVADO })
    })

    test('Deve retornar o solicitante quando ele for um administrador ativo', async () => {
        await expect(exigirAdministrador(repositorio(administrador), administrador.id.valor)).resolves.toBe(administrador)
    })

    test('Deve negar acesso quando o solicitante não for administrador, estiver desativado, não existir ou não for informado', async () => {
        const casos = [
            exigirAdministrador(repositorio(membro), membro.id.valor),
            exigirAdministrador(repositorio(administrador.desativar(desativadoEm)), administrador.id.valor),
            exigirAdministrador(repositorio(null), administrador.id.valor),
            exigirAdministrador(repositorio(administrador), undefined)
        ]
        for (const resultado of casos) {
            await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutorizado)
            await expect(resultado).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        }
    })

    test('Deve ignorar a contagem de administradores quando o usuário não for administrador ativo', async () => {
        for (const usuario of [membro, administrador.desativar(desativadoEm)]) {
            const repo = repositorio(usuario)
            await expect(impedirRemocaoUltimoAdministrador(repo, usuario)).resolves.toBeUndefined()
            expect(repo.contarAdministradoresAtivos).not.toHaveBeenCalled()
        }
    })
})
