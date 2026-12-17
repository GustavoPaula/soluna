import '@fastify/jwt'
import type fastifyJwt from '@fastify/jwt'
import type { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import type { Permissao } from '@soluna/modulos/usuarios/modelo/permissao-usuario.ov'

declare module '@fastify/jwt' {
    /** Namespaces registrados em `construirApp` (`app.jwt.access` e `app.jwt.refresh`). */
    export interface JWT {
        access: JWT
        refresh: JWT
    }

    export interface FastifyJWT {
        user: {
            permissao: Permissao
            sub: string
            sid: string
        }
    }
}

declare module 'fastify' {
    interface FastifyRequest {
        usuarioAutenticado: Usuario | null
        accessJwtVerify<Decoded extends fastifyJwt.VerifyPayloadType>(options?: fastifyJwt.FastifyJwtVerifyOptions | Partial<fastifyJwt.VerifyOptions>): Promise<Decoded>
        refreshJwtVerify<Decoded extends fastifyJwt.VerifyPayloadType>(options?: fastifyJwt.FastifyJwtVerifyOptions | Partial<fastifyJwt.VerifyOptions>): Promise<Decoded>
    }
    interface FastifyReply {
        accessJwtSign(payload: fastifyJwt.SignPayloadType, options?: fastifyJwt.FastifyJwtSignOptions): Promise<string>
        refreshJwtSign(payload: fastifyJwt.SignPayloadType, options?: fastifyJwt.FastifyJwtSignOptions): Promise<string>
    }
}
