import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/client'

export type ClientePrisma = PrismaClient

/** Cria o cliente do PostgreSQL. Quem chama informa a URL de conexão; este pacote não lê o `.env`. */
export function criarPrisma(urlConexao: string): ClientePrisma {
    return new PrismaClient({
        adapter: new PrismaPg({ connectionString: urlConexao })
    })
}
