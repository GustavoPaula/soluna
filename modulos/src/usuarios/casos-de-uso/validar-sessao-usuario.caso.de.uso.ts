import CasoDeUso from '@/compartilhados/caso-de-uso'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'

export default class ValidarSessaoUsuarioCasoDeUso implements CasoDeUso<string, Usuario> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(idUsuario: string): Promise<Usuario> {
        const usuario = await this.repositorio.buscarPorId(idUsuario)
        if (!usuario || usuario.deletadoEm !== null) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Usuário não autenticado.')
        }
        return usuario.semSenha()
    }
}
