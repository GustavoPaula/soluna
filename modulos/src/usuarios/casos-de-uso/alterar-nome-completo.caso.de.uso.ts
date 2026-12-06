import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    novoNomeCompleto: string
}

export default class AlterarNomeCompletoCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await this.repositorio.buscarPorId(idUsuarioLogado)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        const atualizado = usuario.clonar({ nomeCompleto: dados.novoNomeCompleto })
        await this.repositorio.alterarPropriedades(usuario.id.valor, { nomeCompleto: atualizado.nomeCompleto })
    }
}
