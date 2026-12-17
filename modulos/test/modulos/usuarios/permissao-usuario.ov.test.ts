import { describe, expect, test } from 'vitest'
import { PermissaoUsuario } from '@/usuarios/modelo/permissao-usuario.ov'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('PermissaoUsuario', () => {
    test('Deve aceitar as permissões SUPER, ADMIN e MEMBRO', () => {
        expect(PermissaoUsuario.criar('SUPER').valor).toBe('SUPER')
        expect(PermissaoUsuario.criar('ADMIN').valor).toBe('ADMIN')
        expect(PermissaoUsuario.criar('MEMBRO').valor).toBe('MEMBRO')
    })

    test('Deve rejeitar uma permissão vazia', () => {
        expect(() => PermissaoUsuario.criar('')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_VAZIA }))
        expect(() => PermissaoUsuario.criar('   ')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_VAZIA }))
    })

    test('Deve rejeitar valores diferentes de SUPER, ADMIN e MEMBRO', () => {
        expect(() => PermissaoUsuario.criar('visitante')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
        expect(() => PermissaoUsuario.criar('Admin')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
        expect(() => PermissaoUsuario.criar(' ADMIN ')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
    })

    test('Deve informar se a permissão é de administrador', () => {
        expect(PermissaoUsuario.criar('SUPER').ehAdmin()).toBe(true)
        expect(PermissaoUsuario.criar('ADMIN').ehAdmin()).toBe(true)
        expect(PermissaoUsuario.criar('MEMBRO').ehAdmin()).toBe(false)
    })

    test('Deve informar se a permissão é SUPER', () => {
        expect(PermissaoUsuario.criar('SUPER').ehSuper()).toBe(true)
        expect(PermissaoUsuario.criar('ADMIN').ehSuper()).toBe(false)
        expect(PermissaoUsuario.criar('MEMBRO').ehSuper()).toBe(false)
    })

    test('Deve considerar atribuíveis apenas as permissões ADMIN e MEMBRO', () => {
        expect(PermissaoUsuario.criar('ADMIN').ehAtribuivel()).toBe(true)
        expect(PermissaoUsuario.criar('MEMBRO').ehAtribuivel()).toBe(true)
        expect(PermissaoUsuario.criar('SUPER').ehAtribuivel()).toBe(false)
    })

    test('Deve comparar permissões pelo valor', () => {
        expect(PermissaoUsuario.criar('ADMIN').igual(PermissaoUsuario.criar('ADMIN'))).toBe(true)
        expect(PermissaoUsuario.criar('ADMIN').igual(PermissaoUsuario.criar('MEMBRO'))).toBe(false)
    })
})
