import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export class PermissaoUsuario extends ObjetoValor<PermissaoUsuario, string> {
    private constructor(valor: string) {
        super(valor)
    }

    public static criar(permissao: string): PermissaoUsuario {
        this.validar(permissao)
        return new PermissaoUsuario(permissao)
    }

    private static validar(permissao: string): void {
        if (!permissao.trim())
            throw new ErroValidacao(Erros.PERMISSAO_USUARIO_VAZIA, 'A permissão não pode ser vazia')
        if (permissao !== 'ADMIN' && permissao !== 'MEMBRO') {
            throw new ErroValidacao(Erros.PERMISSAO_USUARIO_INVALIDA, 'A permissão não é válida')
        }
    }
}
