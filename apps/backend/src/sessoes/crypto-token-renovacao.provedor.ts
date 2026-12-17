import { createHash, randomBytes } from 'node:crypto'
import type ProvedorTokenRenovacao from '@soluna/modulos/sessoes/provedores/token-renovacao.provedor'

/** Token de 32 bytes aleatórios em base64url; o hash é SHA-256 em hexadecimal. */
export class CryptoTokenRenovacao implements ProvedorTokenRenovacao {
    gerar(): string {
        return randomBytes(32).toString('base64url')
    }

    hash(token: string): string {
        return createHash('sha256').update(token).digest('hex')
    }
}
