import CasoDeUso from '@/compartilhados/caso-de-uso'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'

export type DadosEntrada = {
    id: string
    usuarioId: string
    hashAtual: string
    agora?: Date
}

export default class EncerrarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, boolean> {
    constructor(private readonly repositorio: SessaoRepositorio) {}

    /** Retorna `true` quando a sessão ativa foi revogada. */
    async executar(dados: DadosEntrada): Promise<boolean> {
        return this.repositorio.revogar(dados.id, dados.usuarioId, dados.hashAtual, dados.agora ?? new Date())
    }
}
