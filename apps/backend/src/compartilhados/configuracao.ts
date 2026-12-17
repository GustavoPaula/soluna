import { z } from 'zod'

const NIVEIS_LOG = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const

const inteiro = (padrao: number, minimo: number, maximo: number) => z.coerce.number().int().min(minimo).max(maximo).default(padrao)

/** Variáveis que o backend usa. As do Docker (`BD_USUARIO`, `BD_SENHA`, `BD_BANCO_DE_DADOS`) não entram aqui. */
const esquemaConfiguracao = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
        PORTA: inteiro(3333, 1, 65535),
        NIVEL_LOG: z.enum(NIVEIS_LOG).default('info'),
        /** Quantos proxies reversos ficam na frente do backend. Com 0, o IP de quem acessa é o da conexão. */
        PROXIES_CONFIAVEIS: inteiro(0, 0, 5),
        DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'Deve ser uma URL do PostgreSQL (postgresql://...).'),
        JWT_ACESSO_SEGREDO: z.string().min(32),
        JWT_RENOVACAO_SEGREDO: z.string().min(32),
        /** Validade do access token. A do refresh token acompanha a sessão (7 dias). */
        ACESSO_TOKEN_SEGUNDOS: inteiro(900, 60, 3600),
        /** Custo do bcrypt: cada ponto a mais dobra o tempo de gerar e comparar a senha. */
        BCRYPT_CUSTO: inteiro(10, 10, 14)
    })
    .refine((dados) => dados.JWT_ACESSO_SEGREDO !== dados.JWT_RENOVACAO_SEGREDO, {
        message: 'Os segredos JWT de acesso e renovação devem ser diferentes.',
        path: ['JWT_RENOVACAO_SEGREDO']
    })

export type Configuracao = z.infer<typeof esquemaConfiguracao>

/** Valida as variáveis de ambiente. Valores vazios (`PORTA=`) contam como ausentes e recebem o padrão. */
export function validarConfiguracao(variaveis: Record<string, string | undefined>): Configuracao {
    const preenchidas = Object.fromEntries(Object.entries(variaveis).filter(([, valor]) => valor !== undefined && valor.trim() !== ''))
    const resultado = esquemaConfiguracao.safeParse(preenchidas)

    if (!resultado.success) {
        throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(resultado.error)}`)
    }

    return resultado.data
}
