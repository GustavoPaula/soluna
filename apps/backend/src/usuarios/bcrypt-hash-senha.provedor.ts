import bcrypt from 'bcryptjs'
import type ProvedorHashSenha from '@soluna/modulos/usuarios/provedores/hash-senha.provedor'

export class BcryptHashSenha implements ProvedorHashSenha {
    /** @param custo custo do bcrypt (`BCRYPT_CUSTO`); hashes antigos continuam válidos com o custo em que foram gerados. */
    constructor(private readonly custo: number) {}

    async gerar(senha: string): Promise<string> {
        const salt = await bcrypt.genSalt(this.custo)
        return bcrypt.hash(senha, salt)
    }

    comparar(senha: string, senhaHash: string): Promise<boolean> {
        return bcrypt.compare(senha, senhaHash)
    }
}
