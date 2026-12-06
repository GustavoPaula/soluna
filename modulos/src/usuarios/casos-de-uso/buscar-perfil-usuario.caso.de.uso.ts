import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'

export default class BuscarPerfilUsuarioCasoDeUso implements CasoDeUso<string, Usuario> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(idUsuarioLogado: string): Promise<Usuario> {
        const usuario = await this.repositorio.buscarPorId(idUsuarioLogado)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }
        return usuario.semSenha()
    }
}
