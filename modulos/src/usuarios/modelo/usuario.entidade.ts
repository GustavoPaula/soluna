import { Email } from '@/compartilhados/email.ov'
import Entidade, { EntidadePropriedades } from '@/compartilhados/entidade'
import { SenhaHash } from '@/compartilhados/senha-hash.ov'
import { NomeCompleto } from '@/compartilhados/nome-completo.ov'
import { PermissaoUsuario } from '@/compartilhados/permissao-usuario.ov'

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
    public readonly permissao: string
    public readonly deletadoEm: Date | null

    private constructor(propriedades: UsuarioPropriedades) {
        super(propriedades)
        this.nomeCompleto = NomeCompleto.criar(propriedades.nomeCompleto).valor
        this.email = Email.criar(propriedades.email).valor
        this.#senha =
            propriedades.senha !== undefined
                ? SenhaHash.criar(propriedades.senha).valor
                : undefined
        this.permissao = PermissaoUsuario.criar(propriedades.permissao).valor
        this.deletadoEm = propriedades.deletadoEm ?? null
    }

    static criar(propriedades: UsuarioPropriedades): Usuario {
        return new Usuario(propriedades)
    }

    semSenha(): Usuario {
        return this.clonar({ senha: undefined })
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
