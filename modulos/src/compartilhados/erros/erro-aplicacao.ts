export abstract class ErroAplicacao extends Error {
    constructor(
        readonly codigo: string,
        mensagem: string
    ) {
        super(mensagem)
        this.name = new.target.name
    }
}
