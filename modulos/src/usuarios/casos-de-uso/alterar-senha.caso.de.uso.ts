import CasoDeUso from '@/compartilhados/caso-de-uso'
import { buscarUsuarioAtivo } from '@/usuarios/casos-de-uso/verificacoes-usuario'
import { Senha } from '@/usuarios/modelo/senha.ov'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import CriptografiaRepositorio from '@/usuarios/provedores/criptografia.repositorio'

export type DadosEntrada = {
    novaSenha: string
}

export default class AlterarSenhaCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly criptografia: CriptografiaRepositorio
    ) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await buscarUsuarioAtivo(this.repositorio, idUsuarioLogado)

        const senha = Senha.criar(dados.novaSenha).valor
        const hash = await this.criptografia.criptografar(senha)
        await this.repositorio.atualizar(usuario.alterarSenha(hash))
    }
}
