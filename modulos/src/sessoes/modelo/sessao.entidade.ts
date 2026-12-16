import Entidade, { type EntidadePropriedades } from '@/compartilhados/entidade'
import { Id } from '@/compartilhados/id.ov'
import { RefreshTokenHash } from '@/sessoes/modelo/refresh-token-hash.ov'
import { DataCriacaoSessao } from '@/sessoes/modelo/data-criacao-sessao.ov'
import { DataExpiracaoSessao } from '@/sessoes/modelo/data-expiracao-sessao.ov'
import { DataRevogacaoSessao } from '@/sessoes/modelo/data-revogacao-sessao.ov'

/** Duração de uma sessão a partir do login: 7 dias. */
export const DURACAO_SESSAO_EM_SEGUNDOS = 7 * 24 * 60 * 60

export type IniciarSessaoPropriedades = {
    usuarioId: string
    refreshTokenHash: string
    agora: Date
}

export interface SessaoPropriedades extends EntidadePropriedades<string> {
    usuarioId: string
    refreshTokenHash: string
    criadaEm: Date
    expiraEm: Date
    revogadaEm?: Date | null
}

export class Sessao extends Entidade<Sessao, SessaoPropriedades> {
    readonly usuarioId: string
    readonly refreshTokenHash: string
    readonly criadaEm: Date
    readonly expiraEm: Date
    readonly revogadaEm: Date | null

    private constructor(propriedades: SessaoPropriedades) {
        super(propriedades)
        this.usuarioId = Id.criar(propriedades.usuarioId).valor
        this.refreshTokenHash = RefreshTokenHash.criar(propriedades.refreshTokenHash).valor
        this.criadaEm = DataCriacaoSessao.criar(propriedades.criadaEm).valor
        this.expiraEm = DataExpiracaoSessao.criar(propriedades.expiraEm, this.criadaEm).valor
        this.revogadaEm = DataRevogacaoSessao.criar(propriedades.revogadaEm).valor
    }

    static criar(propriedades: SessaoPropriedades): Sessao {
        return new Sessao(propriedades)
    }

    static iniciar({ usuarioId, refreshTokenHash, agora }: IniciarSessaoPropriedades): Sessao {
        return new Sessao({
            usuarioId,
            refreshTokenHash,
            criadaEm: agora,
            expiraEm: new Date(agora.getTime() + DURACAO_SESSAO_EM_SEGUNDOS * 1000)
        })
    }

    estaAtiva(agora: Date): boolean {
        return this.revogadaEm === null && this.expiraEm > agora
    }

    foiRevogada(): boolean {
        return this.revogadaEm !== null
    }

    segundosRestantes(agora: Date): number {
        return Math.max(0, Math.floor((this.expiraEm.getTime() - agora.getTime()) / 1000))
    }
}
