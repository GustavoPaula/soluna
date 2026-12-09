import { describe, expect, test } from 'vitest'
import { DataRevogacaoSessao } from '@/compartilhados/data-revogacao-sessao.ov'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DataRevogacaoSessao', () => {
    test('Deve aceitar uma data de revogação válida', () => {
        const data = new Date('2026-01-02T00:00:00Z')
        expect(DataRevogacaoSessao.criar(data).valor).toEqual(data)
    })

    test('Deve representar uma sessão sem revogação com valor nulo', () => {
        expect(DataRevogacaoSessao.criar().valor).toBeNull()
        expect(DataRevogacaoSessao.criar(null).valor).toBeNull()
    })

    test('Deve rejeitar uma data de revogação inválida', () => {
        expect(() => DataRevogacaoSessao.criar(new Date(NaN))).toThrow(ErroValidacao)
        expect(() => DataRevogacaoSessao.criar(new Date(NaN))).toThrow(expect.objectContaining({ codigo: Erros.DATA_REVOGACAO_SESSAO_INVALIDA }))
    })

    test('Deve comparar datas de revogação pelo instante representado', () => {
        const primeira = DataRevogacaoSessao.criar(new Date('2026-01-02T00:00:00Z'))
        expect(primeira.igual(DataRevogacaoSessao.criar(new Date('2026-01-02T00:00:00Z')))).toBe(true)
        expect(primeira.diferente(DataRevogacaoSessao.criar())).toBe(true)
        expect(DataRevogacaoSessao.criar().igual(DataRevogacaoSessao.criar(null))).toBe(true)
    })
})
