import Fastify from 'fastify'
import fastifyCookie from '@fastify/cookie'
import { env } from '@/compartilhados/env'

const app = Fastify({ logger: true })

app.register(fastifyCookie)

app.listen({ host: '0.0.0.0', port: env.PORTA }).then(() => {
    console.log(`Servidor HTTP executando na porta: ${env.PORTA}!`)
})
