import { describe, expect, test } from 'vitest'
import { DataDesativacao } from '@/usuarios/modelo/data-desativacao.ov'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('DataDesativacao', () => {
    test('Deve aceitar uma data de desativação válida', () => {
        const data = new Date('2026-01-02T00:00:00Z')
        expect(DataDesativacao.criar(data).valor).toEqual(data)
    })

    test('Deve representar um usuário ativo com valor nulo', () => {
        expect(DataDesativacao.criar().valor).toBeNull()
        expect(DataDesativacao.criar(null).valor).toBeNull()
    })

    test('Deve rejeitar uma data de desativação inválida', () => {
        expect(() => DataDesativacao.criar(new Date(NaN))).toThrow(ErroValidacao)
        expect(() => DataDesativacao.criar(new Date(NaN))).toThrow(expect.objectContaining({ codigo: Erros.DATA_DESATIVACAO_INVALIDA }))
    })

    test('Deve comparar datas de desativação pelo instante representado', () => {
        const primeira = DataDesativacao.criar(new Date('2026-01-02T00:00:00Z'))
        expect(primeira.igual(DataDesativacao.criar(new Date('2026-01-02T00:00:00Z')))).toBe(true)
        expect(primeira.diferente(DataDesativacao.criar())).toBe(true)
        expect(DataDesativacao.criar().igual(DataDesativacao.criar(null))).toBe(true)
    })
})
