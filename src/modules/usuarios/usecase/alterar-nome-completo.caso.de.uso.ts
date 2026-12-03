import CasoDeUso from '@/modules/shared/caso-de-uso'
import UsuarioRepositorio from '@/modules/usuarios/provider/usuario.repositorio'
import { ErroNaoEncontrado } from '@/modules/shared/erros/erro-nao-encontrado'
import Erros from '@/modules/shared/erros/constants-erros'

export type DadosEntrada = {
    novoNomeCompleto: string
}

export default class AlterarNomeCompletoCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repo: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await this.repo.buscarPorId(idUsuarioLogado)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        const atualizado = usuario.clone({ nomeCompleto: dados.novoNomeCompleto })
        await this.repo.alterarProps(usuario.id.valor, { nomeCompleto: atualizado.nomeCompleto })
    }
}
