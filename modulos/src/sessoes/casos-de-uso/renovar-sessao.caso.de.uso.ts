import CasoDeUso from '@/compartilhados/caso-de-uso'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    id: string
    usuarioId: string
    hashAtual: string
    novoHash: string
    agora?: Date
}

export default class RenovarSessaoCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repositorio: SessaoRepositorio) {}

    async executar(dados: DadosEntrada): Promise<void> {
        const rotacionada = await this.repositorio.rotacionar(dados.id, dados.usuarioId, dados.hashAtual, dados.novoHash, dados.agora ?? new Date())
        if (!rotacionada) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão inválida ou expirada.')
        }
    }
}
