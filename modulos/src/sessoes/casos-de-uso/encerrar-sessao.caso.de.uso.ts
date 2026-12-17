import CasoDeUso from '@/compartilhados/caso-de-uso'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import type ProvedorTokenRenovacao from '@/sessoes/provedores/token-renovacao.provedor'

export type DadosEntrada = {
    id: string
    usuarioId: string
    /** Token de renovação apresentado pelo cliente. */
    token: string
    agora?: Date
}

export default class EncerrarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, boolean> {
    constructor(
        private readonly repositorio: SessaoRepositorio,
        private readonly tokens: ProvedorTokenRenovacao
    ) {}

    /** Retorna `true` quando a sessão ativa foi revogada. */
    async executar(dados: DadosEntrada): Promise<boolean> {
        return this.repositorio.revogar(dados.id, dados.usuarioId, this.tokens.hash(dados.token), dados.agora ?? new Date())
    }
}
