import type { Sessao } from '@/sessoes/modelo/sessao.entidade'

export default interface SessaoRepositorio {
    criar(sessao: Sessao): Promise<void>
    buscarAtiva(id: string, usuarioId: string, agora: Date): Promise<Sessao | null>
    rotacionar(id: string, usuarioId: string, hashAtual: string, novoHash: string, agora: Date): Promise<boolean>
    revogar(id: string, usuarioId: string, hashAtual: string, agora: Date): Promise<boolean>
    revogarTodasDoUsuario(usuarioId: string, agora: Date): Promise<void>
    /** Revoga as sessões ativas do usuário, exceto `sessaoAtualId`. */
    revogarOutrasDoUsuario(usuarioId: string, sessaoAtualId: string, agora: Date): Promise<void>
    /** Apaga as sessões que expiraram ou foram revogadas antes de `antesDe` e retorna quantas foram apagadas. */
    removerEncerradas(antesDe: Date): Promise<number>
}
