import { ObjetoValor } from '@/compartilhados/objeto-valor'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'

export class Email extends ObjetoValor<Email, string> {
    private constructor(valor: string) {
        super(valor)
    }

    public static criar(email: string): Email {
        this.validar(email)
        return new Email(email)
    }

    public parteLocal(): string {
        return this.valor.slice(0, this.valor.indexOf('@'))
    }

    public dominio(): string {
        return this.valor.slice(this.valor.indexOf('@') + 1)
    }

    private static validar(email: string): void {
        const formatoEmail =
            /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![\s\S])/

        if (!email.trim())
            throw new ErroValidacao(
                Erros.EMAIL_VAZIO,
                'O e-mail não pode ser vazio'
            )
        if (email.length > 120)
            throw new ErroValidacao(
                Erros.EMAIL_GRANDE,
                'O e-mail não pode ter mais de 120 caracteres'
            )
        if (!formatoEmail.test(email))
            throw new ErroValidacao(
                Erros.EMAIL_INVALIDO,
                'O e-mail não é válido'
            )
        if (email.indexOf('@') > 64)
            throw new ErroValidacao(
                Erros.EMAIL_INVALIDO,
                'O e-mail não é válido'
            )
    }
}
