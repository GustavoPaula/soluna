import CasoDeUso from '@/compartilhados/caso-de-uso'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'

export type DadosEntrada = {
    idUsuario: string
}

export default class DesativarUsuarioCasoDeUso implements CasoDeUso<
    DadosEntrada,
    void
> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada): Promise<void> {
        const usuario = await this.repositorio.buscarPorId(dados.idUsuario)

        if (!usuario) {
            throw new ErroNaoEncontrado(
                Erros.USUARIO_NAO_ENCONTRADO,
                'Usuário não encontrado'
            )
        }

        if (usuario.deletadoEm !== null) {
            return
        }

        await this.repositorio.desativarUsuario(usuario.id.valor, new Date())
    }
}
