import { config } from 'dotenv'
import { z } from 'zod'
import { resolve } from 'node:path'

config({ path: resolve(__dirname, '../../../../.env') })

const envSchema = z.object({
    BD_USUARIO: z.string(),
    BD_SENHA: z.string(),
    BD_BANCO_DE_DADOS: z.string(),
    DATABASE_URL: z.string(),
    PORTA: z.preprocess((value) => value === '' ? undefined : value, z.coerce.number().default(3333))
})

const _env = envSchema.safeParse(process.env)

if (_env.success === false) {
    console.error('❌ Variáveis de ambiente inválidas', _env.error.format())

    throw new Error('Variáveis de ambiente inválidas.')
}

export const env = _env.data
