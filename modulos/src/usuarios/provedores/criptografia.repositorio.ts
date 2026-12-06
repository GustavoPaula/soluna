export default interface CriptografiaRepositorio {
    criptografar(senha: string): Promise<string>
    comparar(senha: string, senhaHash: string): Promise<boolean>
}
