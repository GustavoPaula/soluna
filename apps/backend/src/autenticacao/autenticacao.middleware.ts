import type { FastifyRequest } from 'fastify'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@soluna/modulos/compartilhados/erros/erro-nao-autorizado'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'
import type ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import type ValidarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import { z } from 'zod'

export function verificarJwt(validarUsuario: ValidarSessaoUsuarioCasoDeUso, validarSessao: ValidarSessaoCasoDeUso) {
    return async (request: FastifyRequest) => {
        await request.accessJwtVerify()
        if (!z.uuid().safeParse(request.user.sub).success || !z.uuid().safeParse(request.user.sid).success) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Token inválido.')
        }
        await validarSessao.executar({ id: request.user.sid, usuarioId: request.user.sub })
        request.usuarioAutenticado = await validarUsuario.executar({ idUsuario: request.user.sub })
    }
}

export function verificarPermissaoUsuario(permissao: 'ADMIN' | 'MEMBRO') {
    return async (request: FastifyRequest) => {
        if (request.usuarioAutenticado?.permissao !== permissao) {
            throw new ErroNaoAutorizado(Erros.ACESSO_NEGADO, 'Permissão insuficiente.')
        }
    }
}
