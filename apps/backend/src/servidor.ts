import { prisma } from '@soluna/bd/prisma/client'
import { env } from '@/compartilhados/env'
import { construirApp } from '@/app'
import { UsuarioPrisma } from '@/usuarios/usuario.prisma'
import { BcryptHashSenha } from '@/usuarios/bcrypt-hash-senha.provedor'
import { SessaoPrisma } from '@/sessoes/sessao.prisma'
import { CryptoTokenRenovacao } from '@/sessoes/crypto-token-renovacao.provedor'

async function iniciar() {
    const app = await construirApp({
        segredoAcesso: env.JWT_ACESSO_SEGREDO,
        segredoRenovacao: env.JWT_RENOVACAO_SEGREDO,
        adaptadores: {
            usuarios: new UsuarioPrisma(),
            hashSenha: new BcryptHashSenha(),
            sessoes: new SessaoPrisma(),
            tokensRenovacao: new CryptoTokenRenovacao()
        },
        logger: { level: 'info' },
        aoFechar: () => prisma.$disconnect()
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
