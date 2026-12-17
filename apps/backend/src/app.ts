import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyJwt from '@fastify/jwt'
import { tratarErros } from '@/compartilhados/tratador-erros'
import { montarDependencias, type Adaptadores } from '@/dependencias'
import { rotasAutenticacao } from '@/autenticacao/autenticacao.rota'
import { rotasUsuarios } from '@/usuarios/usuario.rota'

export type OpcoesApp = {
    segredoAcesso: string
    segredoRenovacao: string
    adaptadores: Adaptadores
    /** Configuração do logger do Fastify. Desligado quando omitido. */
    logger?: FastifyServerOptions['logger']
    /** Executado quando o app é fechado, por exemplo para desconectar o banco. */
    aoFechar?: () => Promise<void>
}

/** Cria o app com plugins, tratador de erros e rotas, sem abrir a porta. */
export async function construirApp(opcoes: OpcoesApp): Promise<FastifyInstance> {
    const app = Fastify({ logger: opcoes.logger ?? false })
    const dependencias = montarDependencias(opcoes.adaptadores)

    app.setErrorHandler(tratarErros)
    app.decorateRequest('usuarioAutenticado', null)
    await app.register(fastifyCookie)
    await app.register(fastifyJwt, {
        secret: opcoes.segredoAcesso,
        namespace: 'access'
    })
    await app.register(fastifyJwt, {
        secret: opcoes.segredoRenovacao,
        namespace: 'refresh',
        cookie: { cookieName: 'refreshToken', signed: false }
    })

    await app.register(rotasAutenticacao, { controller: dependencias.autenticacaoController })
    await app.register(rotasUsuarios, { controller: dependencias.usuarioController, autenticar: dependencias.autenticar })

    const aoFechar = opcoes.aoFechar
    if (aoFechar) {
        app.addHook('onClose', async () => {
            await aoFechar()
        })
    }

    return app
}
