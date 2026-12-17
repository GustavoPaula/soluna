import CasoDeUso from '@/compartilhados/caso-de-uso'
import type { Sessao } from '@/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import type ProvedorTokenRenovacao from '@/sessoes/provedores/token-renovacao.provedor'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    id: string
    usuarioId: string
    /** Token de renovação apresentado pelo cliente. */
    tokenAtual: string
    agora?: Date
}

export type Saida = {
    /** Sessão já com o hash do novo token. */
    sessao: Sessao
    tokenRenovacao: string
}

export default class RenovarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, Saida> {
    constructor(
        private readonly repositorio: SessaoRepositorio,
        private readonly tokens: ProvedorTokenRenovacao
    ) {}

    /** Troca o token da sessão ativa por um novo. Um token já trocado é recusado. */
    async executar(dados: DadosEntrada): Promise<Saida> {
        const agora = dados.agora ?? new Date()
        const sessao = await this.repositorio.buscarAtiva(dados.id, dados.usuarioId, agora)
        if (!sessao || !sessao.estaAtiva(agora)) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão inválida ou expirada.')
        }

        const tokenRenovacao = this.tokens.gerar()
        const novoHash = this.tokens.hash(tokenRenovacao)
        const rotacionada = await this.repositorio.rotacionar(dados.id, dados.usuarioId, this.tokens.hash(dados.tokenAtual), novoHash, agora)
        if (!rotacionada) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão inválida ou expirada.')
        }

        return { sessao: sessao.clonar({ refreshTokenHash: novoHash }), tokenRenovacao }
    }
}
