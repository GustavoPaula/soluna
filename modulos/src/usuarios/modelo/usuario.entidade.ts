import { Email } from '@/compartilhados/email.ov'
import Entidade, { EntidadePropriedades } from '@/compartilhados/entidade'
import { SenhaHash } from '@/usuarios/modelo/senha-hash.ov'
import { NomeCompleto } from '@/usuarios/modelo/nome-completo.ov'
import { PermissaoUsuario, type Permissao } from '@/usuarios/modelo/permissao-usuario.ov'
import { DataDesativacao } from '@/usuarios/modelo/data-desativacao.ov'
import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import Erros from '@/compartilhados/erros/constantes-erros'

export interface UsuarioPropriedades extends EntidadePropriedades<string> {
    nomeCompleto: string
    email: string
    senha?: string | undefined
    permissao: string
    deletadoEm?: Date | null
}

export class Usuario extends Entidade<Usuario, UsuarioPropriedades> {
    public readonly nomeCompleto: string
    public readonly email: string
    readonly #senha: string | undefined
    public readonly permissao: Permissao
    public readonly deletadoEm: Date | null

    private constructor(propriedades: UsuarioPropriedades) {
        super(propriedades)
        this.nomeCompleto = NomeCompleto.criar(propriedades.nomeCompleto).valor
        this.email = Email.criar(propriedades.email).valor
        this.#senha = propriedades.senha !== undefined ? SenhaHash.criar(propriedades.senha).valor : undefined
        this.permissao = PermissaoUsuario.criar(propriedades.permissao).valor
        this.deletadoEm = DataDesativacao.criar(propriedades.deletadoEm).valor
    }

    static criar(propriedades: UsuarioPropriedades): Usuario {
        return new Usuario(propriedades)
    }

    ehAdmin(): boolean {
        return PermissaoUsuario.criar(this.permissao).ehAdmin()
    }

    ehSuper(): boolean {
        return PermissaoUsuario.criar(this.permissao).ehSuper()
    }

    estaAtivo(): boolean {
        return this.deletadoEm === null
    }

    alterarNomeCompleto(nomeCompleto: string): Usuario {
        return this.clonar({ nomeCompleto })
    }

    alterarEmail(email: string): Usuario {
        return this.clonar({ email })
    }

    alterarSenha(senhaHash: string): Usuario {
        return this.clonar({ senha: senhaHash })
    }

    /** O SUPER não muda de permissão, e a SUPER não pode ser atribuída pela aplicação. */
    alterarPermissao(permissao: string): Usuario {
        this.impedirAlteracaoDoSuper()
        if (!PermissaoUsuario.criar(permissao).ehAtribuivel()) {
            throw new ErroRegraNegocio(Erros.PERMISSAO_NAO_ATRIBUIVEL, 'Esta permissão não pode ser atribuída')
        }
        return this.clonar({ permissao })
    }

    /** O SUPER não pode ser desativado. */
    desativar(agora: Date): Usuario {
        this.impedirAlteracaoDoSuper()
        if (!this.estaAtivo()) return this
        return this.clonar({ deletadoEm: agora })
    }

    semSenha(): Usuario {
        return this.clonar({ senha: undefined })
    }

    get senha(): string | undefined {
        return this.#senha
    }

    private impedirAlteracaoDoSuper(): void {
        if (this.ehSuper()) {
            throw new ErroRegraNegocio(Erros.SUPER_PROTEGIDO, 'O usuário SUPER não pode ser rebaixado nem desativado')
        }
    }

    paraJSON() {
        return {
            id: this.id.valor,
            nomeCompleto: this.nomeCompleto,
            email: this.email,
            permissao: this.permissao
        }
    }
}
