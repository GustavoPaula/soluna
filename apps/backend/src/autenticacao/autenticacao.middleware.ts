import type { FastifyRequest } from 'fastify'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@soluna/modulos/compartilhados/erros/erro-nao-autorizado'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'

export async function verificarJwt(request: FastifyRequest) {
    await request.accessJwtVerify()
    if (typeof request.user.sub !== 'string' || !request.user.sub) {
        throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Token inválido.')
    }
}

export function verificarPermissaoUsuario(permissao: 'ADMIN' | 'MEMBRO') {
    return async (request: FastifyRequest) => {
        if (request.user.permissao !== permissao) {
            throw new ErroNaoAutorizado(Erros.ACESSO_NEGADO, 'Permissão insuficiente.')
        }
    }
}
