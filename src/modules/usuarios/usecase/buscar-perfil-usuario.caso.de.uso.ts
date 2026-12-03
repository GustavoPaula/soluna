import CasoDeUso from '@/modules/shared/caso-de-uso'
import UsuarioRepositorio from '@/modules/usuarios/provider/usuario.repositorio'
import { Usuario } from '@/modules/usuarios/model/usuario.entidade'
import { ErroNaoEncontrado } from '@/modules/shared/erros/erro-nao-encontrado'
import Erros from '@/modules/shared/erros/constants-erros'

export default class BuscarPerfilUsuarioCasoDeUso implements CasoDeUso<string, Usuario> {
    constructor(private readonly repo: UsuarioRepositorio) {}

    async executar(idUsuarioLogado: string): Promise<Usuario> {
        const usuario = await this.repo.buscarPorId(idUsuarioLogado)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }
        return usuario.semSenha()
    }
}
