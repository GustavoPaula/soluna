import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export class DataDesativacao extends ObjetoValor<DataDesativacao, Date | null> {
    private constructor(valor: Date | null) {
        super(valor)
    }

    public static criar(valor?: Date | null): DataDesativacao {
        const data = valor ?? null
        this.validar(data)
        return new DataDesativacao(data)
    }

    override igual(outro: DataDesativacao): boolean {
        return outro instanceof DataDesativacao && this.valor?.getTime() === outro.valor?.getTime()
    }

    private static validar(valor: Date | null): void {
        if (valor !== null && !Number.isFinite(valor.getTime())) {
            throw new ErroValidacao(Erros.DATA_DESATIVACAO_INVALIDA, 'A data de desativação do usuário não é válida.')
        }
    }
}
