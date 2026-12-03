import { createHash } from 'node:crypto'
import CasoDeUso from '@/modules/shared/caso-de-uso'
import UsuarioRepositorio from '@/modules/usuarios/provider/usuario.repositorio'
import { ErroValidacao } from '@/modules/shared/erros/erro-validacao'
import Erros from '@/modules/shared/erros/constants-erros'

export type DadosEntrada = { token: string }

export default class VerificarEmailCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repo: Pick<UsuarioRepositorio, 'confirmarToken'>) {}

    async executar(dados: DadosEntrada): Promise<void> {
        if (!/^[A-Za-z0-9_-]{43}$/.test(dados.token)) throw new ErroValidacao(Erros.TOKEN_VERIFICACAO_INVALIDO, 'O token de verificação não é válido')
        const tokenHash = createHash('sha256').update(dados.token).digest('hex')
        if (!await this.repo.confirmarToken(tokenHash)) {
            throw new ErroValidacao(Erros.TOKEN_VERIFICACAO_INVALIDO, 'O token de verificação não é válido')
        }
    }
}
