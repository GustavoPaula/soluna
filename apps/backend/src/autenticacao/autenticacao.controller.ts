import { BcryptRepositorio } from './bcrypt.repositorio'
import { UsuarioPrisma } from './usuario.prisma'

export default class UserController {
    constructor(
        private readonly repo: UsuarioPrisma,
        private readonly cripto: BcryptRepositorio
    ) {}
}
