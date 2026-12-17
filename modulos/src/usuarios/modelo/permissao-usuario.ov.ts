import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export const PERMISSOES = ['SUPER', 'ADMIN', 'MEMBRO'] as const

/** Permissões que podem ser atribuídas pela aplicação. A SUPER só existe por migração. */
export const PERMISSOES_ATRIBUIVEIS = ['ADMIN', 'MEMBRO'] as const satisfies readonly Permissao[]

export type Permissao = (typeof PERMISSOES)[number]

export class PermissaoUsuario extends ObjetoValor<PermissaoUsuario, Permissao> {
    private constructor(valor: Permissao) {
        super(valor)
    }

    public static criar(permissao: string): PermissaoUsuario {
        this.validar(permissao)
        return new PermissaoUsuario(permissao)
    }

    /** O SUPER tem todas as permissões de administrador. */
    public ehAdmin(): boolean {
        return this.valor === 'ADMIN' || this.valor === 'SUPER'
    }

    public ehSuper(): boolean {
        return this.valor === 'SUPER'
    }

    public ehAtribuivel(): boolean {
        return (PERMISSOES_ATRIBUIVEIS as readonly Permissao[]).includes(this.valor)
    }

    private static validar(permissao: string): asserts permissao is Permissao {
        if (!permissao.trim()) throw new ErroValidacao(Erros.PERMISSAO_USUARIO_VAZIA, 'A permissão não pode ser vazia')
        if (!PERMISSOES.includes(permissao as Permissao)) {
            throw new ErroValidacao(Erros.PERMISSAO_USUARIO_INVALIDA, 'A permissão não é válida')
        }
    }
}
