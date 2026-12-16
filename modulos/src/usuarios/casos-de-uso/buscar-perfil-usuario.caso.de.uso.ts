import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { buscarUsuarioAtivo } from '@/usuarios/casos-de-uso/verificacoes-usuario'

export type DadosEntrada = {
    idUsuario: string
}

export default class BuscarPerfilUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, Usuario> {
    constructor(private readonly repositorio: UsuarioRepositorio) {}

    async executar(dados: DadosEntrada): Promise<Usuario> {
        const usuario = await buscarUsuarioAtivo(this.repositorio, dados.idUsuario)
        return usuario.semSenha()
    }
}
