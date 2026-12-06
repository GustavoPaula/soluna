import { config } from 'dotenv'
import { resolve } from 'node:path'

config({ path: resolve(__dirname, '../../../.env') })
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@soluna/db/prisma/generated/client'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('A variável DATABASE_URL não está definida.')
}

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
})
