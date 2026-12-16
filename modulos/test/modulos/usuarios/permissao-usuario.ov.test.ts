import { describe, expect, test } from 'vitest'
import { PermissaoUsuario } from '@/usuarios/modelo/permissao-usuario.ov'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('PermissaoUsuario', () => {
    test('Deve aceitar as permissões ADMIN e MEMBRO', () => {
        expect(PermissaoUsuario.criar('ADMIN').valor).toBe('ADMIN')
        expect(PermissaoUsuario.criar('MEMBRO').valor).toBe('MEMBRO')
    })

    test('Deve rejeitar uma permissão vazia', () => {
        expect(() => PermissaoUsuario.criar('')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_VAZIA }))
        expect(() => PermissaoUsuario.criar('   ')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_VAZIA }))
    })

    test('Deve rejeitar valores diferentes de ADMIN e MEMBRO', () => {
        expect(() => PermissaoUsuario.criar('visitante')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
        expect(() => PermissaoUsuario.criar('Admin')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
        expect(() => PermissaoUsuario.criar(' ADMIN ')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
    })

    test('Deve informar se a permissão é de administrador', () => {
        expect(PermissaoUsuario.criar('ADMIN').ehAdmin()).toBe(true)
        expect(PermissaoUsuario.criar('MEMBRO').ehAdmin()).toBe(false)
    })

    test('Deve comparar permissões pelo valor', () => {
        expect(PermissaoUsuario.criar('ADMIN').igual(PermissaoUsuario.criar('ADMIN'))).toBe(true)
        expect(PermissaoUsuario.criar('ADMIN').igual(PermissaoUsuario.criar('MEMBRO'))).toBe(false)
    })
})
