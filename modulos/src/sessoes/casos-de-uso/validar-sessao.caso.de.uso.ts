import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export default class ValidarSessaoCasoDeUso {
    constructor(private readonly repositorio: SessaoRepositorio) {}
    async executar(id: string, usuarioId: string, agora = new Date()) {
        const sessao = await this.repositorio.buscarAtiva(id, usuarioId, agora)
        if (!sessao || !sessao.estaAtiva(agora)) throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão inválida ou expirada.')
        return sessao
    }
}
