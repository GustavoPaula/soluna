import { Usuario, type UsuarioPropriedades } from '@/usuarios/modelo/usuario.entidade'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@/usuarios/provedores/listagem-usuarios'

export default interface UsuarioRepositorio {
    salvar(usuario: Usuario): Promise<void>
    alterarPropriedades(id: string, propriedades: Partial<UsuarioPropriedades>): Promise<void>
    buscarPorEmail(email: string): Promise<Usuario | null>
    buscarPorId(id: string): Promise<Usuario | null>
    listar(dados: ListarUsuariosEntrada): Promise<ListarUsuariosSaida>
    desativarUsuario(id: string, deletadoEm: Date): Promise<void>
}
