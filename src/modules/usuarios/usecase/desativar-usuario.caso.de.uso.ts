import CasoDeUso from '@/modules/shared/caso-de-uso'
import { ErroNaoAutorizado } from '@/modules/shared/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/modules/shared/erros/erro-nao-encontrado'
import Erros from '@/modules/shared/erros/constants-erros'
import UsuarioRepositorio from '@/modules/usuarios/provider/usuario.repositorio'

export type DadosEntrada = {
    idUsuario: string
}

export default class DesativarUsuarioCasoDeUso implements CasoDeUso<
    DadosEntrada,
    void
> {
    constructor(private readonly repo: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada): Promise<void> {
        const usuario = await this.repo.buscarPorId(dados.idUsuario)

        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        if (usuario.deletadoEm !== null) {
            return
        }

        if (usuario.administradorSistema) {
            throw new ErroNaoAutorizado(Erros.ADMINISTRADOR_SISTEMA_PROTEGIDO, 'O administrador do sistema está protegido')
        }

        await this.repo.desativarUsuario(
            usuario.id.valor,
            new Date()
        )
    }
}
