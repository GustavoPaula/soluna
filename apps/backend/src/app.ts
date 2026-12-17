import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyJwt from '@fastify/jwt'
import fastifyRateLimit from '@fastify/rate-limit'
import { tratarErros } from '@/compartilhados/tratador-erros'
import { montarDependencias, type Adaptadores } from '@/dependencias'
import { rotasAutenticacao } from '@/autenticacao/autenticacao.rota'
import { rotasUsuarios } from '@/usuarios/usuario.rota'
import { rotasSaude } from '@/saude/saude.rota'

export type OpcoesApp = {
    segredoAcesso: string
    segredoRenovacao: string
    adaptadores: Adaptadores
    /** Usado por `GET /saude` para conferir o banco (por exemplo, `SELECT 1`). */
    verificarBanco: () => Promise<unknown>
    /** Validade do access token em segundos. Padrão: 900 (15 minutos). */
    acessoTokenSegundos?: number
    /** Marca o cookie de renovação como `secure`. Padrão: `false`; o servidor liga em produção. */
    cookieSeguro?: boolean
    /**
     * Quantos proxies reversos ficam na frente do backend (`trustProxy` do Fastify). Define o `request.ip`
     * usado no limite de login. Padrão: 0, o IP da conexão; `X-Forwarded-For` é ignorado.
     */
    proxiesConfiaveis?: number
    /** Configuração do logger do Fastify. Desligado quando omitido. */
    logger?: FastifyServerOptions['logger']
    /** Executado quando o app é fechado, por exemplo para desconectar o banco. */
    aoFechar?: () => Promise<void>
}

/** Cria o app com plugins, tratador de erros e rotas, sem abrir a porta. */
export async function construirApp(opcoes: OpcoesApp): Promise<FastifyInstance> {
    const proxies = opcoes.proxiesConfiaveis ?? 0
    // Confia nos `proxies` endereços mais próximos da conexão (o mesmo que trustProxy numérico, que os tipos não aceitam).
    const app = Fastify({ logger: opcoes.logger ?? false, trustProxy: proxies > 0 ? (_endereco, salto) => salto < proxies : false })
    const dependencias = montarDependencias(opcoes.adaptadores, {
        acessoTokenSegundos: opcoes.acessoTokenSegundos ?? 900,
        cookieSeguro: opcoes.cookieSeguro ?? false
    })

    app.setErrorHandler(tratarErros)
    app.decorateRequest('usuarioAutenticado', null)
    await app.register(fastifyCookie)
    // Sem limite global: cada rota escolhe o seu (por enquanto, só o login).
    await app.register(fastifyRateLimit, { global: false })
    await app.register(fastifyJwt, {
        secret: opcoes.segredoAcesso,
        namespace: 'access'
    })
    await app.register(fastifyJwt, {
        secret: opcoes.segredoRenovacao,
        namespace: 'refresh',
        cookie: { cookieName: 'refreshToken', signed: false }
    })

    await app.register(rotasSaude, { verificarBanco: opcoes.verificarBanco })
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
