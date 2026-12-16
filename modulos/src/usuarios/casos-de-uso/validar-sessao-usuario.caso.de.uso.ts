import CasoDeUso from '@/compartilhados/caso-de-uso'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'

export type DadosEntrada = {
    idUsuario: string
}

export default class ValidarSessaoUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, Usuario> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada): Promise<Usuario> {
        const usuario = await this.repositorio.buscarPorId(dados.idUsuario)
        if (!usuario || !usuario.estaAtivo()) {
            throw new ErroNaoAutenticado(Erros.SESSAO_INVALIDA, 'Usuário não autenticado.')
        }
        return usuario.semSenha()
    }
}
