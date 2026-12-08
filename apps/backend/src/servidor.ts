import Fastify from 'fastify'
import fastifyCookie from '@fastify/cookie'
import fastifyJwt from '@fastify/jwt'
import { env } from '@/compartilhados/env'
import { tratarErros } from '@/compartilhados/tratador-erros'
import { rotasUsuario } from '@/autenticacao/usuario.rota'

const app = Fastify({ logger: true })

app.setErrorHandler(tratarErros)
app.register(fastifyCookie)
app.register(fastifyJwt, {
    secret: env.JWT_ACESSO_SEGREDO,
    namespace: 'access'
})
app.register(fastifyJwt, {
    secret: env.JWT_RENOVACAO_SEGREDO,
    namespace: 'refresh',
    cookie: { cookieName: 'refreshToken', signed: false }
})
app.register(rotasUsuario)

app.listen({ host: '0.0.0.0', port: env.PORTA }).then(() => {
    console.log(`Servidor HTTP executando na porta: ${env.PORTA}!`)
})
