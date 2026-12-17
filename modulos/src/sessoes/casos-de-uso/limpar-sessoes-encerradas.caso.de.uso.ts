import CasoDeUso from '@/compartilhados/caso-de-uso'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'

/** Por quantos dias uma sessão expirada ou revogada fica guardada antes de ser apagada (útil para auditoria). */
export const RETENCAO_SESSAO_ENCERRADA_EM_DIAS = 7

export type DadosEntrada = {
    agora?: Date
}

export default class LimparSessoesEncerradasCasoDeUso implements CasoDeUso<DadosEntrada, number> {
    constructor(private readonly repositorio: SessaoRepositorio) {}

    /** Apaga as sessões encerradas (expiradas ou revogadas) há mais de 7 dias e retorna quantas foram apagadas. */
    async executar(dados: DadosEntrada = {}): Promise<number> {
        const agora = dados.agora ?? new Date()
        const antesDe = new Date(agora.getTime() - RETENCAO_SESSAO_ENCERRADA_EM_DIAS * 24 * 60 * 60 * 1000)
        return this.repositorio.removerEncerradas(antesDe)
    }
}
