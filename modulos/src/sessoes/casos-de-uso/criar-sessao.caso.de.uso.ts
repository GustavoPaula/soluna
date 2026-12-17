import CasoDeUso from '@/compartilhados/caso-de-uso'
import { Sessao } from '@/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import type ProvedorTokenRenovacao from '@/sessoes/provedores/token-renovacao.provedor'

export type DadosEntrada = {
    usuarioId: string
    agora?: Date
}

export type Saida = {
    sessao: Sessao
    /** Token entregue ao cliente; a sessão guarda só o hash dele. */
    tokenRenovacao: string
}

export default class CriarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, Saida> {
    constructor(
        private readonly repositorio: SessaoRepositorio,
        private readonly tokens: ProvedorTokenRenovacao
    ) {}

    async executar(dados: DadosEntrada): Promise<Saida> {
        const tokenRenovacao = this.tokens.gerar()
        const sessao = Sessao.iniciar({
            usuarioId: dados.usuarioId,
            refreshTokenHash: this.tokens.hash(tokenRenovacao),
            agora: dados.agora ?? new Date()
        })
        await this.repositorio.criar(sessao)
        return { sessao, tokenRenovacao }
    }
}
