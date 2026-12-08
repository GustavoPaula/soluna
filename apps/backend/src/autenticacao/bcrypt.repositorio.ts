import bcrypt from 'bcryptjs'
import CriptografiaRepositorio from '@soluna/modulos/usuarios/provedores/criptografia.repositorio'

export class BcryptRepositorio implements CriptografiaRepositorio {
    async criptografar(senha: string): Promise<string> {
        const salt = await bcrypt.genSalt(10)
        return bcrypt.hash(senha, salt)
    }

    comparar(senha: string, senhaHash: string): Promise<boolean> {
        return bcrypt.compare(senha, senhaHash)
    }
}
