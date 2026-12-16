import CasoDeUso from '@/compartilhados/caso-de-uso'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import type SessaoRepositorio from '@/sessoes/provedores/sessao.repositorio'
import { exigirAdministrador, impedirRemocaoUltimoAdministrador } from '@/usuarios/casos-de-uso/verificacoes-usuario'

export type DadosEntrada = {
    idUsuario: string
}

export default class DesativarUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly sessoes: SessaoRepositorio
    ) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        await exigirAdministrador(this.repositorio, idUsuarioLogado)

        const usuario = await this.repositorio.buscarPorId(dados.idUsuario)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        if (!usuario.estaAtivo()) {
            return
        }

        await impedirRemocaoUltimoAdministrador(this.repositorio, usuario)

        const agora = new Date()
        await this.repositorio.atualizar(usuario.desativar(agora))
        await this.sessoes.revogarTodasDoUsuario(usuario.id.valor, agora)
    }
}
