import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export class DataRevogacaoSessao extends ObjetoValor<DataRevogacaoSessao, Date | null> {
    private constructor(valor: Date | null) {
        super(valor)
    }

    public static criar(valor?: Date | null): DataRevogacaoSessao {
        const data = valor ?? null
        this.validar(data)
        return new DataRevogacaoSessao(data)
    }

    override igual(outro: DataRevogacaoSessao): boolean {
        return outro instanceof DataRevogacaoSessao && this.valor?.getTime() === outro.valor?.getTime()
    }

    private static validar(valor: Date | null): void {
        if (valor !== null && !Number.isFinite(valor.getTime())) {
            throw new ErroValidacao(Erros.DATA_REVOGACAO_SESSAO_INVALIDA, 'A data de revogação da sessão não é válida.')
        }
    }
}
