export default interface ProvedorTokenRenovacao {
    /** Gera um token de renovação aleatório e imprevisível. Só o cliente guarda o token. */
    gerar(): string
    /** Hash determinístico do token, gravado na sessão no lugar dele: SHA-256 em hexadecimal (`RefreshTokenHash`). */
    hash(token: string): string
}
