import { Email } from '@/compartilhados/email.ov'
import { exigirAdministrador } from '@/usuarios/casos-de-uso/verificacoes-usuario'
import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import CriptografiaRepositorio from '@/usuarios/provedores/criptografia.repositorio'
import { Senha } from '@/usuarios/modelo/senha.ov'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { ErroDuplicidade } from '@/compartilhados/erros/erro-duplicidade'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    nomeCompleto: string
    email: string
    senha: string
    permissao: string
}

export default class AdicionarUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, void> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly criptografia: CriptografiaRepositorio
    ) {}

    async executar(usuario: DadosEntrada, idUsuarioLogado: string): Promise<void> {
        await exigirAdministrador(this.repositorio, idUsuarioLogado)
        const senhaValida = Senha.criar(usuario.senha).valor

        const usuarioExistente = await this.repositorio.buscarPorEmail(Email.criar(usuario.email).valor)
        if (usuarioExistente) {
            throw new ErroDuplicidade(Erros.EMAIL_JA_CADASTRADO, 'O e-mail já está cadastrado')
        }

        const senhaHash = await this.criptografia.criptografar(senhaValida)
        const novoUsuario = Usuario.criar({
            nomeCompleto: usuario.nomeCompleto,
            email: usuario.email,
            senha: senhaHash,
            permissao: usuario.permissao
        })
        await this.repositorio.salvar(novoUsuario)
    }
}
