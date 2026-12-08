import '@fastify/jwt'
import type fastifyJwt from '@fastify/jwt'
import type { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'

declare module '@fastify/jwt' {
    export interface FastifyJWT {
        user: {
            permissao: 'ADMIN' | 'MEMBRO'
            sub: string
        }
    }
}

declare module 'fastify' {
    interface FastifyRequest {
        usuarioAutenticado: Usuario | null
        accessJwtVerify<Decoded extends fastifyJwt.VerifyPayloadType>(
            options?:
                | fastifyJwt.FastifyJwtVerifyOptions
                | Partial<fastifyJwt.VerifyOptions>
        ): Promise<Decoded>
        refreshJwtVerify<Decoded extends fastifyJwt.VerifyPayloadType>(
            options?:
                | fastifyJwt.FastifyJwtVerifyOptions
                | Partial<fastifyJwt.VerifyOptions>
        ): Promise<Decoded>
    }
    interface FastifyReply {
        accessJwtSign(
            payload: fastifyJwt.SignPayloadType,
            options?: fastifyJwt.FastifyJwtSignOptions
        ): Promise<string>
        refreshJwtSign(
            payload: fastifyJwt.SignPayloadType,
            options?: fastifyJwt.FastifyJwtSignOptions
        ): Promise<string>
    }
}
