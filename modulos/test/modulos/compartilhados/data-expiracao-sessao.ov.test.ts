import { describe, expect, test } from 'vitest'
import { DataExpiracaoSessao } from '@/compartilhados/data-expiracao-sessao.ov'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DataExpiracaoSessao', () => {
    const criacao = new Date('2026-01-01T00:00:00Z')

    test('Deve aceitar uma data de expiração posterior à criação', () => {
        const expiracao = new Date('2026-01-02T00:00:00Z')
        expect(DataExpiracaoSessao.criar(expiracao, criacao).valor).toEqual(expiracao)
    })

    test('Deve rejeitar uma data de expiração inválida', () => {
        expect(() => DataExpiracaoSessao.criar(new Date(NaN), criacao)).toThrow(ErroValidacao)
        expect(() => DataExpiracaoSessao.criar(new Date(NaN), criacao)).toThrow(expect.objectContaining({ codigo: Erros.DATA_EXPIRACAO_SESSAO_INVALIDA }))
    })

    test('Deve comparar datas de expiração pelo instante representado', () => {
        const primeira = DataExpiracaoSessao.criar(new Date('2026-01-02T00:00:00Z'), criacao)
        expect(primeira.igual(DataExpiracaoSessao.criar(new Date('2026-01-02T00:00:00Z'), criacao))).toBe(true)
        expect(primeira.diferente(DataExpiracaoSessao.criar(new Date('2026-01-03T00:00:00Z'), criacao))).toBe(true)
    })

    test('Deve rejeitar expiração igual ou anterior à criação', () => {
        for (const expiracao of [criacao, new Date('2025-12-31T00:00:00Z')]) {
            expect(() => DataExpiracaoSessao.criar(expiracao, criacao)).toThrow(expect.objectContaining({ codigo: Erros.DATA_EXPIRACAO_SESSAO_INVALIDA }))
        }
    })

    test('Deve rejeitar uma data de criação inválida ao validar a expiração', () => {
        expect(() => DataExpiracaoSessao.criar(new Date('2026-01-02T00:00:00Z'), new Date(NaN))).toThrow(expect.objectContaining({ codigo: Erros.DATA_CRIACAO_SESSAO_INVALIDA }))
    })
})
