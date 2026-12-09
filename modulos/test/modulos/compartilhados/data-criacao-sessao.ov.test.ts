import { describe, expect, test } from 'vitest'
import { DataCriacaoSessao } from '@/compartilhados/data-criacao-sessao.ov'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DataCriacaoSessao', () => {
    test('Deve aceitar uma data de criação válida', () => {
        const data = new Date('2026-01-01T00:00:00Z')
        expect(DataCriacaoSessao.criar(data).valor).toEqual(data)
    })

    test('Deve rejeitar uma data de criação inválida', () => {
        expect(() => DataCriacaoSessao.criar(new Date(NaN))).toThrow(ErroValidacao)
        expect(() => DataCriacaoSessao.criar(new Date(NaN))).toThrow(expect.objectContaining({ codigo: Erros.DATA_CRIACAO_SESSAO_INVALIDA }))
    })

    test('Deve comparar datas de criação pelo instante representado', () => {
        expect(DataCriacaoSessao.criar(new Date('2026-01-01T00:00:00Z')).igual(DataCriacaoSessao.criar(new Date('2026-01-01T00:00:00Z')))).toBe(true)
        expect(DataCriacaoSessao.criar(new Date('2026-01-01T00:00:00Z')).diferente(DataCriacaoSessao.criar(new Date('2026-01-02T00:00:00Z')))).toBe(true)
    })
})
