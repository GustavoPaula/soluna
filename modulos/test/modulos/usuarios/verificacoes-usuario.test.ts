import { describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { buscarUsuarioAtivo, exigirSupervisor } from '@/usuarios/casos-de-uso/verificacoes-usuario'

describe('Verificações de usuário', () => {
    const membro = Usuario.criar({ nomeCompleto: 'Maria Silva', email: 'maria@example.com', permissao: 'MEMBRO' })
    const supervisor = Usuario.criar({ nomeCompleto: 'Ana Oliveira', email: 'ana@example.com', permissao: 'SUPERVISOR' })
    const desativadoEm = new Date('2026-01-01')

    function repositorio(usuario: Usuario | null) {
        return { salvar: vi.fn(), atualizar: vi.fn(), buscarPorEmail: vi.fn(), listar: vi.fn(), buscarPorId: vi.fn().mockResolvedValue(usuario) }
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

    test('Deve retornar o solicitante quando ele for um supervisor ativo', async () => {
        await expect(exigirSupervisor(repositorio(supervisor), supervisor.id.valor)).resolves.toBe(supervisor)
    })

    test('Deve negar acesso quando o solicitante não for supervisor, estiver desativado, não existir ou não for informado', async () => {
        const casos = [
            exigirSupervisor(repositorio(membro), membro.id.valor),
            exigirSupervisor(repositorio(supervisor.desativar(desativadoEm)), supervisor.id.valor),
            exigirSupervisor(repositorio(null), supervisor.id.valor),
            exigirSupervisor(repositorio(supervisor), undefined)
        ]
        for (const resultado of casos) {
            await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutorizado)
            await expect(resultado).rejects.toMatchObject({ codigo: Erros.ACESSO_NEGADO })
        }
    })

    test('Deve aceitar o usuário ADMIN como supervisor', async () => {
        const admin = Usuario.criar({ nomeCompleto: 'Administrador Sistema', email: 'admin@admin.com', permissao: 'ADMIN' })
        await expect(exigirSupervisor(repositorio(admin), admin.id.valor)).resolves.toBe(admin)
    })
})
