import type { FastifyRequest } from 'fastify'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@soluna/modulos/compartilhados/erros/erro-nao-autorizado'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'
import type ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import type ValidarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import type { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { z } from 'zod'
import CodigosErroHttp from '@/compartilhados/codigos-erro-http'

export type VerificacaoJwt = (request: FastifyRequest) => Promise<void>

export function verificarJwt(validarUsuario: ValidarSessaoUsuarioCasoDeUso, validarSessao: ValidarSessaoCasoDeUso): VerificacaoJwt {
    return async (request: FastifyRequest) => {
        await request.accessJwtVerify()
        if (!z.uuid().safeParse(request.user.sub).success || !z.uuid().safeParse(request.user.sid).success) {
            throw new ErroNaoAutenticado(CodigosErroHttp.TOKEN_INVALIDO, 'Token inválido ou expirado.')
        }
        await validarSessao.executar({ id: request.user.sid, usuarioId: request.user.sub })
        request.usuarioAutenticado = await validarUsuario.executar({ idUsuario: request.user.sub })
    }
}

/** Primeira barreira para rotas administrativas; o SUPER também é administrador. */
export function verificarAdministrador() {
    return async (request: FastifyRequest) => {
        if (!request.usuarioAutenticado?.ehAdmin()) {
            throw new ErroNaoAutorizado(Erros.ACESSO_NEGADO, 'Permissão insuficiente.')
        }
    }
}

/** Usuário preenchido por `verificarJwt`. Use só em rotas protegidas por ela. */
export function usuarioLogado(request: FastifyRequest): Usuario {
    if (!request.usuarioAutenticado) {
        throw new ErroNaoAutenticado(Erros.SESSAO_INVALIDA, 'Usuário não autenticado.')
    }
    return request.usuarioAutenticado
}
