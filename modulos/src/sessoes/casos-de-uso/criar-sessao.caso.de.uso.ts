import { Sessao, type SessaoPropriedades } from '@/sessoes/modelo/sessao.entidade'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'

export default class CriarSessaoCasoDeUso {
    constructor(private readonly repositorio: SessaoRepositorio) {}
    async executar(dados: SessaoPropriedades): Promise<Sessao> {
        const sessao = Sessao.criar(dados)
        await this.repositorio.criar(sessao)
        return sessao
    }
}
