import { FastifyReply, FastifyRequest } from 'fastify'

export async function verificarJwt(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        await request.accessJwtVerify()
    } catch (err) {
        console.log(err)
        return reply.status(401).send({ message: 'Unauthorized.' })
    }
}

export function verificarPermissaoUsuario(
    permissaoAVerificar: 'ADMIN' | 'MEMBRO'
) {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        const { permissao } = request.user

        if (permissao !== permissaoAVerificar) {
            return reply.status(401).send({ message: 'Unauthorized.' })
        }
    }
}
