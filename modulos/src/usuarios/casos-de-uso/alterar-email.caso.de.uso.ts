import CasoDeUso from '@/compartilhados/caso-de-uso'
import { buscarUsuarioAtivo } from '@/usuarios/casos-de-uso/verificacoes-usuario'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { ErroDuplicidade } from '@/compartilhados/erros/erro-duplicidade'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    novoEmail: string
}

export default class AlterarEmailCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await buscarUsuarioAtivo(this.repositorio, idUsuarioLogado)

        const atualizado = usuario.alterarEmail(dados.novoEmail)
        if (atualizado.email === usuario.email) return

        const usuarioExistente = await this.repositorio.buscarPorEmail(atualizado.email)
        if (usuarioExistente && usuarioExistente.diferente(usuario)) {
            throw new ErroDuplicidade(Erros.EMAIL_JA_CADASTRADO, 'O e-mail já está cadastrado')
        }

        await this.repositorio.atualizar(atualizado)
    }
}
