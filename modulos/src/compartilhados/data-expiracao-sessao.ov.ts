import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'
import { DataCriacaoSessao } from '@/compartilhados/data-criacao-sessao.ov'

export class DataExpiracaoSessao extends ObjetoValor<DataExpiracaoSessao, Date> {
    private constructor(valor: Date) {
        super(valor)
    }

    public static criar(valor: Date, criadaEm: Date): DataExpiracaoSessao {
        DataCriacaoSessao.criar(criadaEm)
        this.validar(valor, criadaEm)
        return new DataExpiracaoSessao(valor)
    }

    override igual(outro: DataExpiracaoSessao): boolean {
        return outro instanceof DataExpiracaoSessao && this.valor.getTime() === outro.valor.getTime()
    }

    private static validar(valor: Date, criadaEm: Date): void {
        if (!Number.isFinite(valor.getTime()) || valor <= criadaEm) {
            throw new ErroValidacao(Erros.DATA_EXPIRACAO_SESSAO_INVALIDA, 'A data de expiração deve ser válida e posterior à criação da sessão.')
        }
    }
}
