import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export default class RenovarSessaoCasoDeUso {
    constructor(private readonly repositorio: SessaoRepositorio) {}
    async executar(id: string, usuarioId: string, hashAtual: string, novoHash: string, agora = new Date()) {
        if (!(await this.repositorio.rotacionar(id, usuarioId, hashAtual, novoHash, agora)))
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão inválida ou expirada.')
    }
}
