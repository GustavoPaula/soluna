import { describe, expect, test } from 'vitest'
import { RefreshTokenHash } from '@soluna/modulos/sessoes/modelo/refresh-token-hash.ov'
import { CryptoTokenRenovacao } from '@/sessoes/crypto-token-renovacao.provedor'

describe('CryptoTokenRenovacao', () => {
    const provedor = new CryptoTokenRenovacao()

    test('Deve gerar tokens de renovação diferentes a cada chamada', () => {
        const tokens = new Set(Array.from({ length: 100 }, () => provedor.gerar()))

        expect(tokens.size).toBe(100)
        for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    })

    test('Deve gerar sempre o mesmo hash SHA-256 aceito pela sessão para o mesmo token', () => {
        const token = provedor.gerar()

        const hash = provedor.hash(token)

        expect(hash).toBe(provedor.hash(token))
        expect(hash).not.toBe(provedor.hash(provedor.gerar()))
        expect(() => RefreshTokenHash.criar(hash)).not.toThrow()
    })
})
