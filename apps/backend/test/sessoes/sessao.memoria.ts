import { Sessao } from '@soluna/modulos/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@soluna/modulos/sessoes/provedores/sessao.repositorio'

export class SessaoMemoria implements SessaoRepositorio {
    private sessoes = new Map<string, Sessao>()
    async criar(sessao: Sessao) {
        this.sessoes.set(sessao.id.valor, sessao)
    }
    async buscarAtiva(id: string, usuarioId: string, agora: Date) {
        const sessao = this.sessoes.get(id)
        return sessao?.usuarioId === usuarioId && sessao.estaAtiva(agora) ? sessao : null
    }
    async rotacionar(id: string, usuarioId: string, hashAtual: string, novoHash: string, agora: Date) {
        const sessao = this.sessoes.get(id)
        if (!sessao || sessao.usuarioId !== usuarioId || !sessao.estaAtiva(agora) || sessao.refreshTokenHash !== hashAtual) return false
        this.sessoes.set(id, sessao.clonar({ refreshTokenHash: novoHash }))
        return true
    }
    async revogar(id: string, usuarioId: string, hashAtual: string, agora: Date) {
        const sessao = this.sessoes.get(id)
        if (!sessao || sessao.usuarioId !== usuarioId || !sessao.estaAtiva(agora) || sessao.refreshTokenHash !== hashAtual) return false
        this.sessoes.set(id, sessao.clonar({ revogadaEm: agora }))
        return true
    }
    async revogarTodasDoUsuario(usuarioId: string, agora: Date) {
        for (const [id, sessao] of this.sessoes) {
            if (sessao.usuarioId === usuarioId && !sessao.foiRevogada()) this.sessoes.set(id, sessao.clonar({ revogadaEm: agora }))
        }
    }
    async revogarOutrasDoUsuario(usuarioId: string, sessaoAtualId: string, agora: Date) {
        for (const [id, sessao] of this.sessoes) {
            if (id !== sessaoAtualId && sessao.usuarioId === usuarioId && !sessao.foiRevogada()) this.sessoes.set(id, sessao.clonar({ revogadaEm: agora }))
        }
    }
    async removerEncerradas(antesDe: Date) {
        let removidas = 0
        for (const [id, sessao] of this.sessoes) {
            const revogadaEm = sessao.revogadaEm
            if (sessao.expiraEm < antesDe || (revogadaEm && revogadaEm < antesDe)) {
                this.sessoes.delete(id)
                removidas++
            }
        }
        return removidas
    }
}
