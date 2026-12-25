import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export const PERMISSOES = ['ADMIN', 'SUPERVISOR', 'MEMBRO'] as const

/** Permissões que podem ser atribuídas pela aplicação. A ADMIN só existe por migração. */
export const PERMISSOES_ATRIBUIVEIS = ['SUPERVISOR', 'MEMBRO'] as const satisfies readonly Permissao[]

export type Permissao = (typeof PERMISSOES)[number]

export class PermissaoUsuario extends ObjetoValor<PermissaoUsuario, Permissao> {
    private constructor(valor: Permissao) {
        super(valor)
    }

    public static criar(permissao: string): PermissaoUsuario {
        this.validar(permissao)
        return new PermissaoUsuario(permissao)
    }

    /** O ADMIN tem todas as permissões de supervisor. */
    public ehSupervisor(): boolean {
        return this.valor === 'SUPERVISOR' || this.valor === 'ADMIN'
    }

    public ehAdmin(): boolean {
        return this.valor === 'ADMIN'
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
