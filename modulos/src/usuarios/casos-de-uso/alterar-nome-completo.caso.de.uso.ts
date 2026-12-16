import CasoDeUso from '@/compartilhados/caso-de-uso'
import { buscarUsuarioAtivo } from '@/usuarios/casos-de-uso/verificacoes-usuario'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'

export type DadosEntrada = {
    novoNomeCompleto: string
}

export default class AlterarNomeCompletoCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await buscarUsuarioAtivo(this.repositorio, idUsuarioLogado)

        await this.repositorio.atualizar(usuario.alterarNomeCompleto(dados.novoNomeCompleto))
    }
}
