import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'

export default class EncerrarSessaoCasoDeUso {
    constructor(private readonly repositorio: SessaoRepositorio) {}
    async executar(id: string, usuarioId: string, hashAtual: string, agora = new Date()) {
        return this.repositorio.revogar(id, usuarioId, hashAtual, agora)
    }
}
