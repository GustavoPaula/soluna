import bcrypt from 'bcryptjs'
import type ProvedorHashSenha from '@soluna/modulos/usuarios/provedores/hash-senha.provedor'

export class BcryptHashSenha implements ProvedorHashSenha {
    async gerar(senha: string): Promise<string> {
        const salt = await bcrypt.genSalt(10)
        return bcrypt.hash(senha, salt)
    }

    comparar(senha: string, senhaHash: string): Promise<boolean> {
        return bcrypt.compare(senha, senhaHash)
    }
}
