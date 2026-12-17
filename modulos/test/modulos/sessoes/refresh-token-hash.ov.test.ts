import { describe, expect, test } from 'vitest'
import { RefreshTokenHash } from '@/sessoes/modelo/refresh-token-hash.ov'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

describe('RefreshTokenHash', () => {
    test('Deve aceitar um hash hexadecimal válido', () => {
        const hash = 'a1'.repeat(32)
        expect(RefreshTokenHash.criar(hash).valor).toBe(hash)
    })

    test('Deve comparar hashes pelo valor', () => {
        const hash = 'a1'.repeat(32)
        expect(RefreshTokenHash.criar(hash).igual(RefreshTokenHash.criar(hash))).toBe(true)
        expect(RefreshTokenHash.criar(hash).igual(RefreshTokenHash.criar('b2'.repeat(32)))).toBe(false)
    })

    test('Deve rejeitar hashes com tamanho diferente de 64 caracteres', () => {
        for (const hash of ['', 'a'.repeat(63), 'a'.repeat(65)]) {
            expect(() => RefreshTokenHash.criar(hash)).toThrow(ErroValidacao)
            expect(() => RefreshTokenHash.criar(hash)).toThrow(expect.objectContaining({ codigo: Erros.REFRESH_TOKEN_HASH_INVALIDO }))
        }
    })

    test('Deve rejeitar caracteres fora do formato hexadecimal minúsculo', () => {
        for (const hash of ['A'.repeat(64), 'g'.repeat(64)]) {
            expect(() => RefreshTokenHash.criar(hash)).toThrow(expect.objectContaining({ codigo: Erros.REFRESH_TOKEN_HASH_INVALIDO }))
        }
    })
})
