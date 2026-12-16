import type { Usuario } from '@/usuarios/modelo/usuario.entidade'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@/usuarios/provedores/listagem-usuarios'

export default interface UsuarioRepositorio {
    salvar(usuario: Usuario): Promise<void>
    /**
     * Grava o estado atual do usuário. Quando o usuário vier sem senha (`semSenha`),
     * o hash armazenado deve ser preservado.
     */
    atualizar(usuario: Usuario): Promise<void>
    buscarPorEmail(email: string): Promise<Usuario | null>
    buscarPorId(id: string): Promise<Usuario | null>
    listar(dados: ListarUsuariosEntrada): Promise<ListarUsuariosSaida>
    contarAdministradoresAtivos(): Promise<number>
}
