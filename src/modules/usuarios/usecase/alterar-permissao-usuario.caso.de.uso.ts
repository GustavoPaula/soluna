import CasoDeUso from '@/modules/shared/caso-de-uso'
import UsuarioRepositorio from '@/modules/usuarios/provider/usuario.repositorio'
import { ErroNaoAutorizado } from '@/modules/shared/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/modules/shared/erros/erro-nao-encontrado'
import Erros from '@/modules/shared/erros/constants-erros'

export type DadosEntrada = {
    idUsuario: string
    novaPermissao: string
}

export default class AlterarPermissaoUsuarioCasoDeUso implements CasoDeUso<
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
            throw new ErroNaoAutorizado(Erros.USUARIO_DESATIVADO, 'O usuário está desativado')
        }

        const atualizado = usuario.clone({
            permissao: dados.novaPermissao
        })

        await this.repo.alterarProps(usuario.id.valor, {
            permissao: atualizado.permissao
        })
    }
}
