import Fastify from 'fastify'
import { env } from './shared/env'

const app = Fastify({ logger: true })

app.listen({ host: '0.0.0.0', port: env.PORTA }).then(() => {
    console.log(`Servidor HTTP executando na porta: ${env.PORTA}!`)
})
