import { ObjetoValor } from '@/compartilhados/objeto-valor'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import Erros from '@/compartilhados/erros/constantes-erros'

export class NomeCompleto extends ObjetoValor<NomeCompleto, string> {
    private constructor(valor: string) {
        super(valor)
    }

    public static criar(nome: string): NomeCompleto {
        this.validar(nome)
        return new NomeCompleto(nome)
    }

    private static validar(nome: string): void {
        const caracteresPermitidos = /^[\p{L}\p{M} ]+$/u
        const espacosConsecutivos = / {2}/

        if (!nome.trim()) {
            throw new ErroValidacao(
                Erros.NOME_VAZIO,
                'O nome não pode ser vazio'
            )
        }

        if (!caracteresPermitidos.test(nome)) {
            throw new ErroValidacao(
                Erros.NOME_CARACTERES_INVALIDOS,
                'O nome contém caracteres inválidos'
            )
        }
        if (espacosConsecutivos.test(nome)) {
            throw new ErroValidacao(
                Erros.NOME_ESPACOS_CONSECUTIVOS,
                'O nome não pode conter espaços consecutivos'
            )
        }

        if (nome.trim().split(' ').length < 2) {
            throw new ErroValidacao(
                Erros.NOME_SEM_SOBRENOME,
                'O nome deve conter sobrenome'
            )
        }
        if (nome.length < 10) {
            throw new ErroValidacao(
                Erros.NOME_PEQUENO,
                'O nome deve ter pelo menos 10 caracteres'
            )
        }

        if (nome.length > 100) {
            throw new ErroValidacao(
                Erros.NOME_GRANDE,
                'O nome não pode ter mais de 100 caracteres'
            )
        }
    }
}
