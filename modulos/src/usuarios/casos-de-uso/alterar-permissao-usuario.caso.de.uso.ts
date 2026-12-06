import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { ErroNaoAutorizado } from '@/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    idUsuario: string
    novaPermissao: string
}

export default class AlterarPermissaoUsuarioCasoDeUso implements CasoDeUso<
    DadosEntrada,
    void
> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada): Promise<void> {
        const usuario = await this.repositorio.buscarPorId(dados.idUsuario)

        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        if (usuario.deletadoEm !== null) {
            throw new ErroNaoAutorizado(Erros.USUARIO_DESATIVADO, 'O usuário está desativado')
        }

        const atualizado = usuario.clonar({
            permissao: dados.novaPermissao
        })

        await this.repositorio.alterarPropriedades(usuario.id.valor, {
            permissao: atualizado.permissao
        })
    }
}
