import CasoDeUso from '@/compartilhados/caso-de-uso'
import { Sessao } from '@/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'

export type DadosEntrada = {
    usuarioId: string
    refreshTokenHash: string
    agora?: Date
}

export default class CriarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, Sessao> {
    constructor(private readonly repositorio: SessaoRepositorio) {}

    async executar(dados: DadosEntrada): Promise<Sessao> {
        const sessao = Sessao.iniciar({
            usuarioId: dados.usuarioId,
            refreshTokenHash: dados.refreshTokenHash,
            agora: dados.agora ?? new Date()
        })
        await this.repositorio.criar(sessao)
        return sessao
    }
}
