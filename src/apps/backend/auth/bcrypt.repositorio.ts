import bcrypt from 'bcryptjs'
import CryptoRepositorio from '@/modules/usuarios/provider/crypto.repositorio'

export class BcryptRepositorio implements CryptoRepositorio {
    async criptografar(senha: string): Promise<string> {
        const salt = await bcrypt.genSalt(10)
        return bcrypt.hash(senha, salt)
    }

    comparar(senha: string, senhaHash: string): Promise<boolean> {
        return bcrypt.compare(senha, senhaHash)
    }
}
