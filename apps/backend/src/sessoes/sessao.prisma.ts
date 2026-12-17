import type { ClientePrisma } from '@soluna/bd/prisma/client'
import { Sessao } from '@soluna/modulos/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@soluna/modulos/sessoes/provedores/sessao.repositorio'

export class SessaoPrisma implements SessaoRepositorio {
    constructor(private readonly prisma: ClientePrisma) {}

    async criar(sessao: Sessao): Promise<void> {
        await this.prisma.sessao.create({
            data: {
                id: sessao.id.valor,
                usuarioId: sessao.usuarioId,
                refreshTokenHash: sessao.refreshTokenHash,
                criadaEm: sessao.criadaEm,
                expiraEm: sessao.expiraEm,
                revogadaEm: sessao.revogadaEm
            }
        })
    }

    async buscarAtiva(id: string, usuarioId: string, agora: Date): Promise<Sessao | null> {
        const sessao = await this.prisma.sessao.findFirst({ where: { id, usuarioId, revogadaEm: null, expiraEm: { gt: agora } } })
        return sessao ? Sessao.criar(sessao) : null
    }

    async rotacionar(id: string, usuarioId: string, hashAtual: string, novoHash: string, agora: Date): Promise<boolean> {
        const resultado = await this.prisma.sessao.updateMany({
            where: { id, usuarioId, refreshTokenHash: hashAtual, revogadaEm: null, expiraEm: { gt: agora } },
            data: { refreshTokenHash: novoHash }
        })
        return resultado.count === 1
    }

    async revogar(id: string, usuarioId: string, hashAtual: string, agora: Date): Promise<boolean> {
        const resultado = await this.prisma.sessao.updateMany({
            where: { id, usuarioId, refreshTokenHash: hashAtual, revogadaEm: null, expiraEm: { gt: agora } },
            data: { revogadaEm: agora }
        })
        return resultado.count === 1
    }

    async revogarTodasDoUsuario(usuarioId: string, agora: Date): Promise<void> {
        await this.prisma.sessao.updateMany({ where: { usuarioId, revogadaEm: null }, data: { revogadaEm: agora } })
    }

    async revogarOutrasDoUsuario(usuarioId: string, sessaoAtualId: string, agora: Date): Promise<void> {
        await this.prisma.sessao.updateMany({ where: { usuarioId, revogadaEm: null, id: { not: sessaoAtualId } }, data: { revogadaEm: agora } })
    }

    async removerEncerradas(antesDe: Date): Promise<number> {
        const resultado = await this.prisma.sessao.deleteMany({ where: { OR: [{ expiraEm: { lt: antesDe } }, { revogadaEm: { lt: antesDe } }] } })
        return resultado.count
    }
}
