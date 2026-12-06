import {
    Usuario,
    type UsuarioPropriedades
} from '@/usuarios/modelo/usuario.entidade'

export default interface UsuarioRepositorio {
    salvar(usuario: Usuario): Promise<void>
    alterarPropriedades(
        id: string,
        propriedades: Partial<UsuarioPropriedades>
    ): Promise<void>
    buscarPorEmail(email: string): Promise<Usuario | null>
    buscarPorId(id: string): Promise<Usuario | null>
    desativarUsuario(id: string, deletadoEm: Date): Promise<void>
}
