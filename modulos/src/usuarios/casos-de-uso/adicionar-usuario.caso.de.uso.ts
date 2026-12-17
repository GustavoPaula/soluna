import { PermissaoUsuario } from '@/usuarios/modelo/permissao-usuario.ov'
import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import { Email } from '@/compartilhados/email.ov'
import { exigirAdministrador } from '@/usuarios/casos-de-uso/verificacoes-usuario'
import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import ProvedorHashSenha from '@/usuarios/provedores/hash-senha.provedor'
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

export default class AdicionarUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, Usuario> {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly hashSenha: ProvedorHashSenha
    ) {}

    /** Retorna o usuário criado, sem a senha. */
    async executar(usuario: DadosEntrada, idUsuarioLogado: string): Promise<Usuario> {
        await exigirAdministrador(this.repositorio, idUsuarioLogado)
        if (!PermissaoUsuario.criar(usuario.permissao).ehAtribuivel()) {
            throw new ErroRegraNegocio(Erros.PERMISSAO_NAO_ATRIBUIVEL, 'Esta permissão não pode ser atribuída')
        }
        const senhaValida = Senha.criar(usuario.senha).valor

        const usuarioExistente = await this.repositorio.buscarPorEmail(Email.criar(usuario.email).valor)
        if (usuarioExistente) {
            throw new ErroDuplicidade(Erros.EMAIL_JA_CADASTRADO, 'O e-mail já está cadastrado')
        }

        const senhaHash = await this.hashSenha.gerar(senhaValida)
        const novoUsuario = Usuario.criar({
            nomeCompleto: usuario.nomeCompleto,
            email: usuario.email,
            senha: senhaHash,
            permissao: usuario.permissao
        })
        await this.repositorio.salvar(novoUsuario)
        return novoUsuario.semSenha()
    }
}
