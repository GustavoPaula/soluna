import { describe, expect, test } from 'vitest'
import { BcryptHashSenha } from '@/usuarios/bcrypt-hash-senha.provedor'

describe('BcryptHashSenha', () => {
    test('Deve gerar o hash com o custo configurado', async () => {
        const hash = await new BcryptHashSenha(11).gerar('senha123')

        expect(hash).toMatch(/^\$2[aby]\$11\$/)
    })

    test('Deve conferir senhas com hashes gerados em outro custo', async () => {
        const hashAntigo = await new BcryptHashSenha(10).gerar('senha123')
        const provedor = new BcryptHashSenha(11)

        await expect(provedor.comparar('senha123', hashAntigo)).resolves.toBe(true)
        await expect(provedor.comparar('outra123', hashAntigo)).resolves.toBe(false)
    })
})
