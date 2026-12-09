import Entidade, { type EntidadePropriedades } from '@/compartilhados/entidade'
import { Id } from '@/compartilhados/id.ov'
import { RefreshTokenHash } from '@/compartilhados/refresh-token-hash.ov'
import { DataCriacaoSessao } from '@/compartilhados/data-criacao-sessao.ov'
import { DataExpiracaoSessao } from '@/compartilhados/data-expiracao-sessao.ov'
import { DataRevogacaoSessao } from '@/compartilhados/data-revogacao-sessao.ov'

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
    estaAtiva(agora: Date): boolean {
        return this.revogadaEm === null && this.expiraEm > agora
    }
    foiRevogada(): boolean {
        return this.revogadaEm !== null
    }
}
