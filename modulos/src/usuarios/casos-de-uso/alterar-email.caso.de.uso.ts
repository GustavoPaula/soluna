import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { ErroDuplicidade } from '@/compartilhados/erros/erro-duplicidade'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    novoEmail: string
}

export default class AlterarEmailCasoDeUso implements CasoDeUso<
    DadosEntrada,
    void
> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(
        dados: DadosEntrada,
        idUsuarioLogado: string
    ): Promise<void> {
        const usuario = await this.repositorio.buscarPorId(idUsuarioLogado)
        if (!usuario) {
            throw new ErroNaoEncontrado(
                Erros.USUARIO_NAO_ENCONTRADO,
                'Usuário não encontrado'
            )
        }

        const atualizado = usuario.clonar({ email: dados.novoEmail })
        if (atualizado.email === usuario.email) return

        const usuarioExistente = await this.repositorio.buscarPorEmail(
            atualizado.email
        )

        if (
            usuarioExistente &&
            usuarioExistente.id.valor !== usuario.id.valor
        ) {
            throw new ErroDuplicidade(
                Erros.EMAIL_JA_CADASTRADO,
                'O e-mail já está cadastrado'
            )
        }

        await this.repositorio.alterarPropriedades(usuario.id.valor, {
            email: atualizado.email
        })
    }
}
