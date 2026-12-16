import CasoDeUso from '@/compartilhados/caso-de-uso'
import { Senha } from '@/usuarios/modelo/senha.ov'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import CriptografiaRepositorio from '@/usuarios/provedores/criptografia.repositorio'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    novaSenha: string
}

export default class AlterarSenhaCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly criptografia: CriptografiaRepositorio
    ) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        const usuario = await this.repositorio.buscarPorId(idUsuarioLogado)
        if (!usuario) {
            throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
        }

        const senha = Senha.criar(dados.novaSenha).valor
        const hash = await this.criptografia.criptografar(senha)
        const atualizado = usuario.clonar({ senha: hash })
        await this.repositorio.alterarPropriedades(usuario.id.valor, { senha: atualizado.senha })
    }
}
