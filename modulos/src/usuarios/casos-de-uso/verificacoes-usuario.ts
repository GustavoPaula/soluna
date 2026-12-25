import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import Erros from '@/compartilhados/erros/constantes-erros'
import type { Usuario } from '@/usuarios/modelo/usuario.entidade'
import type UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import type ProvedorHashSenha from '@/usuarios/provedores/hash-senha.provedor'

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

/** Garante que o solicitante existe, está ativo e é supervisor. */
export async function exigirSupervisor(repositorio: UsuarioRepositorio, idSolicitante: string | undefined): Promise<Usuario> {
    const solicitante = idSolicitante ? await repositorio.buscarPorId(idSolicitante) : null
    if (!solicitante || !solicitante.estaAtivo() || !solicitante.ehSupervisor()) {
        throw new ErroNaoAutorizado(Erros.ACESSO_NEGADO, 'Somente supervisores e administradores ativos podem realizar esta operação')
    }
    return solicitante
}

/**
 * Confere a senha atual antes de uma alteração sensível no perfil (D3).
 * Usa 403, e não 401: o usuário continua autenticado, só não pode fazer a alteração.
 */
export async function conferirSenhaAtual(hashSenha: ProvedorHashSenha, usuario: Usuario, senhaAtual: string): Promise<void> {
    const confere = usuario.senha ? await hashSenha.comparar(senhaAtual, usuario.senha) : false
    if (!confere) {
        throw new ErroNaoAutorizado(Erros.SENHA_ATUAL_INCORRETA, 'A senha atual está incorreta')
    }
}
