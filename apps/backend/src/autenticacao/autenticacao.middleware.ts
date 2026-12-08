import type { FastifyRequest } from 'fastify'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@soluna/modulos/compartilhados/erros/erro-nao-autorizado'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'
import type ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'

export function verificarJwt(validarSessao: ValidarSessaoUsuarioCasoDeUso) {
    return async (request: FastifyRequest) => {
        await request.accessJwtVerify()
        if (typeof request.user.sub !== 'string' || !request.user.sub) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Token inválido.')
        }
        request.usuarioAutenticado = await validarSessao.executar(request.user.sub)
    }
}

export function verificarPermissaoUsuario(permissao: 'ADMIN' | 'MEMBRO') {
    return async (request: FastifyRequest) => {
        if (request.usuarioAutenticado?.permissao !== permissao) {
            throw new ErroNaoAutorizado(Erros.ACESSO_NEGADO, 'Permissão insuficiente.')
        }
    }
}
