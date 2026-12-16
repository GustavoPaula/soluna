export default interface ProvedorHashSenha {
    gerar(senha: string): Promise<string>
    comparar(senha: string, senhaHash: string): Promise<boolean>
}
