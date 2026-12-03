import { ObjetoValor } from '@/modules/shared/objeto-valor'
import { ErroValidacao } from '@/modules/shared/erros/erro-validacao'
import Erros from '@/modules/shared/erros/constants-erros'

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
