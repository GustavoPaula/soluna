import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import { ObjetoValor } from '@/compartilhados/objeto-valor'

export class Senha extends ObjetoValor<Senha, string> {
    private constructor(valor: string) {
        super(valor)
    }

    public static criar(senha: string): Senha {
        this.validar(senha)
        return new Senha(senha)
    }

    private static validar(senha: string): void {
        const tamanho = Array.from(senha).length

        if (tamanho === 0) throw new ErroValidacao(Erros.SENHA_VAZIA, 'A senha não pode ser vazia')
        if (tamanho < 6) throw new ErroValidacao(Erros.SENHA_PEQUENA, 'A senha deve ter pelo menos 6 caracteres')
        if (tamanho > 50) throw new ErroValidacao(Erros.SENHA_GRANDE, 'A senha não pode ter mais de 50 caracteres')
        if (senha.includes(' ')) throw new ErroValidacao(Erros.SENHA_CONTEM_ESPACOS, 'A senha não pode conter espaços')
        // TextEncoder (e não Buffer) porque a regra também roda no navegador, na validação dos formulários da web.
        if (new TextEncoder().encode(senha).length > 72) {
            throw new ErroValidacao(Erros.SENHA_EXCEDE_LIMITE_BCRYPT, 'A senha não pode exceder 72 bytes')
        }
    }
}
