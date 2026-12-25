import { describe, expect, test } from 'vitest'
import { PermissaoUsuario } from '@/usuarios/modelo/permissao-usuario.ov'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('PermissaoUsuario', () => {
    test('Deve aceitar as permissões ADMIN, SUPERVISOR e MEMBRO', () => {
        expect(PermissaoUsuario.criar('ADMIN').valor).toBe('ADMIN')
        expect(PermissaoUsuario.criar('SUPERVISOR').valor).toBe('SUPERVISOR')
        expect(PermissaoUsuario.criar('MEMBRO').valor).toBe('MEMBRO')
    })

    test('Deve rejeitar uma permissão vazia', () => {
        expect(() => PermissaoUsuario.criar('')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_VAZIA }))
        expect(() => PermissaoUsuario.criar('   ')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_VAZIA }))
    })

    test('Deve rejeitar valores diferentes de ADMIN, SUPERVISOR e MEMBRO', () => {
        expect(() => PermissaoUsuario.criar('visitante')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
        expect(() => PermissaoUsuario.criar('Admin')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
        expect(() => PermissaoUsuario.criar(' SUPERVISOR ')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
    })

    test('Deve informar se a permissão é de supervisor', () => {
        expect(PermissaoUsuario.criar('ADMIN').ehSupervisor()).toBe(true)
        expect(PermissaoUsuario.criar('SUPERVISOR').ehSupervisor()).toBe(true)
        expect(PermissaoUsuario.criar('MEMBRO').ehSupervisor()).toBe(false)
    })

    test('Deve informar se a permissão é ADMIN', () => {
        expect(PermissaoUsuario.criar('ADMIN').ehAdmin()).toBe(true)
        expect(PermissaoUsuario.criar('SUPERVISOR').ehAdmin()).toBe(false)
        expect(PermissaoUsuario.criar('MEMBRO').ehAdmin()).toBe(false)
    })

    test('Deve considerar atribuíveis apenas as permissões SUPERVISOR e MEMBRO', () => {
        expect(PermissaoUsuario.criar('SUPERVISOR').ehAtribuivel()).toBe(true)
        expect(PermissaoUsuario.criar('MEMBRO').ehAtribuivel()).toBe(true)
        expect(PermissaoUsuario.criar('ADMIN').ehAtribuivel()).toBe(false)
    })

    test('Deve comparar permissões pelo valor', () => {
        expect(PermissaoUsuario.criar('SUPERVISOR').igual(PermissaoUsuario.criar('SUPERVISOR'))).toBe(true)
        expect(PermissaoUsuario.criar('SUPERVISOR').igual(PermissaoUsuario.criar('MEMBRO'))).toBe(false)
    })
})
