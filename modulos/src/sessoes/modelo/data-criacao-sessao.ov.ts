import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export class DataCriacaoSessao extends ObjetoValor<DataCriacaoSessao, Date> {
    private constructor(valor: Date) {
        super(valor)
    }

    public static criar(valor: Date): DataCriacaoSessao {
        this.validar(valor)
        return new DataCriacaoSessao(valor)
    }

    override igual(outro: DataCriacaoSessao): boolean {
        return outro instanceof DataCriacaoSessao && this.valor.getTime() === outro.valor.getTime()
    }

    private static validar(valor: Date): void {
        if (!Number.isFinite(valor.getTime())) {
            throw new ErroValidacao(Erros.DATA_CRIACAO_SESSAO_INVALIDA, 'A data de criação da sessão não é válida.')
        }
    }
}
