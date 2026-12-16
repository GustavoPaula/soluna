import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export class RefreshTokenHash extends ObjetoValor<RefreshTokenHash, string> {
    private constructor(valor: string) {
        super(valor)
    }

    public static criar(valor: string): RefreshTokenHash {
        this.validar(valor)
        return new RefreshTokenHash(valor)
    }

    private static validar(valor: string): void {
        if (!/^[a-f0-9]{64}$/.test(valor)) {
            throw new ErroValidacao(Erros.REFRESH_TOKEN_HASH_INVALIDO, 'O hash do token de renovação não é válido.')
        }
    }
}
