import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'
import { exigirAdministrador, impedirRemocaoUltimoAdministrador } from '@/usuarios/casos-de-uso/verificacoes-usuario'

export type DadosEntrada = {
    idUsuario: string
    novaPermissao: string
}

export default class AlterarPermissaoUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        await exigirAdministrador(this.repositorio, idUsuarioLogado)

        const usuario = await this.repositorio.buscarPorId(dados.idUsuario)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        if (!usuario.estaAtivo()) {
            throw new ErroRegraNegocio(Erros.USUARIO_DESATIVADO, 'O usuário está desativado')
        }

        const atualizado = usuario.alterarPermissao(dados.novaPermissao)
        if (!atualizado.ehAdmin()) {
            await impedirRemocaoUltimoAdministrador(this.repositorio, usuario)
        }

        await this.repositorio.atualizar(atualizado)
    }
}
