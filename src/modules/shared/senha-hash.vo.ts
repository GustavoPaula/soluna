import { ObjetoValor } from '@/modules/shared/objeto-valor'
import { ErroValidacao } from '@/modules/shared/erros/erro-validacao'
import Erros from '@/modules/shared/erros/constants-erros'

export class SenhaHash extends ObjetoValor<SenhaHash, string> {
    private constructor(valor: string) {
        super(valor)
    }

    public static criar(hash: string): SenhaHash {
        this.validar(hash)
        return new SenhaHash(hash)
    }

    private static validar(hash: string): void {
        const formatoBcrypt = /^\$2[aby]\$(?:0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{21}[.Oeu][./A-Za-z0-9]{30}[.CGKOSWaeimquy26](?![\s\S])/

        if (!hash.trim() || !formatoBcrypt.test(hash)) {
            throw new ErroValidacao(Erros.SENHA_HASH_INVALIDA, 'O hash da senha não é válido')
        }
    }
}
