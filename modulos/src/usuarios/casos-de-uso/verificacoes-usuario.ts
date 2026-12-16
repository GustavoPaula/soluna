import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import { ErroRegraNegocio } from '@/compartilhados/erros/erro-regra-negocio'
import Erros from '@/compartilhados/erros/constantes-erros'
import type { Usuario } from '@/usuarios/modelo/usuario.entidade'
import type UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'

/** Busca o usuário logado e garante que ele existe e está ativo. */
export async function buscarUsuarioAtivo(repositorio: UsuarioRepositorio, idUsuario: string): Promise<Usuario> {
    const usuario = await repositorio.buscarPorId(idUsuario)
    if (!usuario) {
        throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
    }
    if (!usuario.estaAtivo()) {
        throw new ErroNaoAutenticado(Erros.USUARIO_DESATIVADO, 'O usuário está desativado')
    }
    return usuario
}

/** Garante que o solicitante existe, está ativo e é administrador. */
export async function exigirAdministrador(repositorio: UsuarioRepositorio, idSolicitante: string | undefined): Promise<Usuario> {
    const solicitante = idSolicitante ? await repositorio.buscarPorId(idSolicitante) : null
    if (!solicitante || !solicitante.estaAtivo() || !solicitante.ehAdmin()) {
        throw new ErroNaoAutorizado(Erros.ACESSO_NEGADO, 'Somente administradores ativos podem realizar esta operação')
    }
    return solicitante
}

/** Impede que a operação deixe o sistema sem nenhum administrador ativo. */
export async function impedirRemocaoUltimoAdministrador(repositorio: UsuarioRepositorio, usuario: Usuario): Promise<void> {
    if (!usuario.ehAdmin() || !usuario.estaAtivo()) return

    const administradoresAtivos = await repositorio.contarAdministradoresAtivos()
    if (administradoresAtivos <= 1) {
        throw new ErroRegraNegocio(Erros.ULTIMO_ADMINISTRADOR, 'O sistema precisa de pelo menos um administrador ativo')
    }
}
