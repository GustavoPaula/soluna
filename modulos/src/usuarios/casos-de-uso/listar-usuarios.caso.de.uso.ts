import CasoDeUso from '@/compartilhados/caso-de-uso'
import type UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@/usuarios/provedores/listagem-usuarios'
import { exigirAdministrador } from '@/usuarios/casos-de-uso/verificacoes-usuario'

export type DadosEntrada = ListarUsuariosEntrada

export default class ListarUsuariosCasoDeUso implements CasoDeUso<DadosEntrada, ListarUsuariosSaida> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada, idUsuarioLogado: string): Promise<ListarUsuariosSaida> {
        await exigirAdministrador(this.repositorio, idUsuarioLogado)
        const resultado = await this.repositorio.listar(dados)

        return {
            usuarios: resultado.usuarios.map((usuario) => usuario.semSenha()),
            proximoCursor: resultado.proximoCursor
        }
    }
}
