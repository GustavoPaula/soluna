import { criarPrisma } from '@soluna/bd/prisma/client'
import { env } from '@/compartilhados/env'
import { construirApp } from '@/app'
import { UsuarioPrisma } from '@/usuarios/usuario.prisma'
import { BcryptHashSenha } from '@/usuarios/bcrypt-hash-senha.provedor'
import { SessaoPrisma } from '@/sessoes/sessao.prisma'
import { CryptoTokenRenovacao } from '@/sessoes/crypto-token-renovacao.provedor'
import { agendarLimpezaSessoes } from '@/sessoes/limpeza-sessoes'
import LimparSessoesEncerradasCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/limpar-sessoes-encerradas.caso.de.uso'

async function iniciar() {
    const prisma = criarPrisma(env.DATABASE_URL)
    const sessoes = new SessaoPrisma(prisma)
    let cancelarLimpezaSessoes = () => {}
    const app = await construirApp({
        segredoAcesso: env.JWT_ACESSO_SEGREDO,
        segredoRenovacao: env.JWT_RENOVACAO_SEGREDO,
        acessoTokenSegundos: env.ACESSO_TOKEN_SEGUNDOS,
        cookieSeguro: env.NODE_ENV === 'production',
        proxiesConfiaveis: env.PROXIES_CONFIAVEIS,
        adaptadores: {
            usuarios: new UsuarioPrisma(prisma),
            hashSenha: new BcryptHashSenha(env.BCRYPT_CUSTO),
            sessoes,
            tokensRenovacao: new CryptoTokenRenovacao()
        },
        logger: { level: env.NIVEL_LOG },
        verificarBanco: () => prisma.$queryRaw`SELECT 1`,
        aoFechar: async () => {
            cancelarLimpezaSessoes()
            await prisma.$disconnect()
        }
    })

    const encerrar = async (sinal: NodeJS.Signals) => {
        app.log.info(`Sinal ${sinal} recebido, encerrando o servidor.`)
        try {
            await app.close()
            process.exit(0)
        } catch (erro) {
            app.log.error(erro, 'Falha ao encerrar o servidor.')
            process.exit(1)
        }
    }
    process.once('SIGINT', encerrar)
    process.once('SIGTERM', encerrar)

    try {
        await app.listen({ host: '0.0.0.0', port: env.PORTA })
        cancelarLimpezaSessoes = agendarLimpezaSessoes(new LimparSessoesEncerradasCasoDeUso(sessoes), app.log)
    } catch (erro) {
        app.log.error(erro, 'Falha ao iniciar o servidor.')
        await app.close()
        process.exit(1)
    }
}

iniciar().catch((erro: unknown) => {
    console.error('Falha ao criar o servidor.', erro)
    process.exit(1)
})
