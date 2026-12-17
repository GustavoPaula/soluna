import { config } from 'dotenv'
import { resolve } from 'node:path'
import { validarConfiguracao } from '@/compartilhados/configuracao'

// Único ponto do backend que lê o .env da raiz do repositório. O restante recebe os valores já validados.
config({ path: resolve(__dirname, '../../../../.env'), quiet: true })

export const env = validarConfiguracao(process.env)
