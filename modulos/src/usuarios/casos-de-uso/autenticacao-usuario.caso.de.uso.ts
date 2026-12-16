import { Email } from '@/compartilhados/email.ov'
import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import CriptografiaRepositorio from '@/usuarios/provedores/criptografia.repositorio'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    email: string
    senha: string
}

export default class AutenticacaoUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, Usuario> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly criptografia: CriptografiaRepositorio
    ) {}

    async executar(dados: DadosEntrada): Promise<Usuario> {
        const usuario = await this.repositorio.buscarPorEmail(Email.criar(dados.email).valor)
        if (!usuario?.senha || usuario.deletadoEm !== null) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Credenciais inválidas')
        }

        const senhaCorreta = await this.criptografia.comparar(dados.senha, usuario.senha)
        if (!senhaCorreta) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Credenciais inválidas')
        }

        return usuario.semSenha()
    }
}
