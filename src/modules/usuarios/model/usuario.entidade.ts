import { Email } from '@/modules/shared/email.vo'
import Entidade, { EntidadeProps } from '@/modules/shared/entidade'
import { SenhaHash } from '@/modules/shared/senha-hash.vo'
import { NomeCompleto } from '@/modules/shared/nome-completo.vo'
import { PermissaoUsuario } from '@/modules/shared/permissao-usuario.vo'
import Erros from '@/modules/shared/erros/constants-erros'
import { ErroValidacao } from '@/modules/shared/erros/erro-validacao'

export interface UsuarioProps extends EntidadeProps<string> {
    nomeCompleto: string
    email: string
    senha?: string | undefined
    permissao: string
    deletadoEm?: Date | null
    emailVerificadoEm?: Date | null
    administradorSistema?: boolean
}

export class Usuario extends Entidade<Usuario, UsuarioProps> {
    public readonly nomeCompleto: string
    public readonly email: string
    readonly #senha: string | undefined
    public readonly permissao: string
    public readonly deletadoEm: Date | null
    public readonly emailVerificadoEm: Date | null
    public readonly administradorSistema: boolean

    private constructor(props: UsuarioProps) {
        super(props)
        this.nomeCompleto = NomeCompleto.criar(props.nomeCompleto).valor
        this.email = Email.criar(props.email).valor
        this.#senha = props.senha !== undefined
            ? SenhaHash.criar(props.senha).valor
            : undefined
        this.permissao = PermissaoUsuario.criar(props.permissao).valor
        this.deletadoEm = props.deletadoEm ?? null
        this.emailVerificadoEm = props.emailVerificadoEm ?? null
        this.administradorSistema = props.administradorSistema ?? false
        if (this.administradorSistema && this.permissao !== 'ADMIN') {
            throw new ErroValidacao(Erros.ADMINISTRADOR_SISTEMA_PERMISSAO_INVALIDA, 'O administrador do sistema deve ter permissão de administrador')
        }
    }

    static criar(props: UsuarioProps): Usuario {
        return new Usuario(props)
    }

    semSenha(): Usuario {
        return this.clone({ senha: undefined })
    }

    get senha(): string | undefined {
        return this.#senha
    }

    get $nomeCompleto(): NomeCompleto {
        return NomeCompleto.criar(this.nomeCompleto)
    }

    get $email(): Email {
        return Email.criar(this.email)
    }

    get $senha(): SenhaHash | undefined {
        return this.senha ? SenhaHash.criar(this.senha) : undefined
    }

    get $permissao(): PermissaoUsuario {
        return PermissaoUsuario.criar(this.permissao)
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
