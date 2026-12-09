import { describe, expect, test } from 'vitest'
import { Sessao } from '@/sessoes/modelo/sessao.entidade'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('Sessao', () => {
    const propriedades = {
        usuarioId: '4fbdaee1-3492-45d3-8539-d87e4d99cce0',
        refreshTokenHash: 'a'.repeat(64),
        criadaEm: new Date('2026-01-01T00:00:00Z'),
        expiraEm: new Date('2026-01-08T00:00:00Z')
    }

    test('Deve considerar ativa a sessão não revogada antes da expiração', () => {
        expect(Sessao.criar(propriedades).estaAtiva(new Date('2026-01-07T00:00:00Z'))).toBe(true)
    })

    test('Deve considerar expirada a sessão na data de expiração', () => {
        expect(Sessao.criar(propriedades).estaAtiva(propriedades.expiraEm)).toBe(false)
    })

    test('Deve considerar inativa uma sessão revogada', () => {
        const sessao = Sessao.criar({ ...propriedades, revogadaEm: new Date('2026-01-02T00:00:00Z') })
        expect(sessao.foiRevogada()).toBe(true)
        expect(sessao.estaAtiva(new Date('2026-01-03T00:00:00Z'))).toBe(false)
    })

    test('Deve rejeitar uma sessão com expiração anterior à criação', () => {
        expect(() => Sessao.criar({ ...propriedades, expiraEm: propriedades.criadaEm })).toThrow(expect.objectContaining({ codigo: Erros.DATA_EXPIRACAO_SESSAO_INVALIDA }))
    })

    test('Deve retornar erro de validação para o hash de renovação inválido', () => {
        expect(() => Sessao.criar({ ...propriedades, refreshTokenHash: 'inválido' })).toThrow(expect.objectContaining({ codigo: Erros.REFRESH_TOKEN_HASH_INVALIDO }))
    })

    test('Deve retornar erro de validação para data de criação inválida', () => {
        expect(() => Sessao.criar({ ...propriedades, criadaEm: new Date(NaN) })).toThrow(expect.objectContaining({ codigo: Erros.DATA_CRIACAO_SESSAO_INVALIDA }))
    })

    test('Deve retornar erro de validação para data de revogação inválida', () => {
        expect(() => Sessao.criar({ ...propriedades, revogadaEm: new Date(NaN) })).toThrow(expect.objectContaining({ codigo: Erros.DATA_REVOGACAO_SESSAO_INVALIDA }))
    })
})
