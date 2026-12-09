import CasoDeUso from '@/compartilhados/caso-de-uso'
import type UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@/usuarios/provedores/listagem-usuarios'

export default class ListarUsuariosCasoDeUso implements CasoDeUso<ListarUsuariosEntrada, ListarUsuariosSaida> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: ListarUsuariosEntrada): Promise<ListarUsuariosSaida> {
        const resultado = await this.repositorio.listar(dados)

        return {
            usuarios: resultado.usuarios.map((usuario) => usuario.semSenha()),
            proximoCursor: resultado.proximoCursor
        }
    }
}
