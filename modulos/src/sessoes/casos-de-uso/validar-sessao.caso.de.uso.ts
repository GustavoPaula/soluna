import CasoDeUso from '@/compartilhados/caso-de-uso'
import type { Sessao } from '@/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    id: string
    usuarioId: string
    agora?: Date
}

export default class ValidarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, Sessao> {
    constructor(private readonly repositorio: SessaoRepositorio) {}

    async executar(dados: DadosEntrada): Promise<Sessao> {
        const agora = dados.agora ?? new Date()
        const sessao = await this.repositorio.buscarAtiva(dados.id, dados.usuarioId, agora)
        if (!sessao || !sessao.estaAtiva(agora)) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão inválida ou expirada.')
        }

        return sessao
    }
}
