import CasoDeUso from '@/compartilhados/caso-de-uso'
import { buscarUsuarioAtivo, conferirSenhaAtual } from '@/usuarios/casos-de-uso/verificacoes-usuario'
import { Senha } from '@/usuarios/modelo/senha.ov'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import ProvedorHashSenha from '@/usuarios/provedores/hash-senha.provedor'
import SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'

export type DadosEntrada = {
    senhaAtual: string
    novaSenha: string
    /** Sessão de quem pediu a alteração: continua ativa, e as demais sessões do usuário são revogadas. */
    sessaoAtualId: string
    agora?: Date
}

export default class AlterarSenhaCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly hashSenha: ProvedorHashSenha,
        private readonly sessoes: SessaoRepositorio
    ) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await buscarUsuarioAtivo(this.repositorio, idUsuarioLogado)

        const senha = Senha.criar(dados.novaSenha).valor
        await conferirSenhaAtual(this.hashSenha, usuario, dados.senhaAtual)

        const hash = await this.hashSenha.gerar(senha)
        await this.repositorio.atualizar(usuario.alterarSenha(hash))
        await this.sessoes.revogarOutrasDoUsuario(usuario.id.valor, dados.sessaoAtualId, dados.agora ?? new Date())
    }
}
