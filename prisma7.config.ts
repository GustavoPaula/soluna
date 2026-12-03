import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'src/apps/backend/prisma/schema.prisma',
  migrations: { path: 'src/apps/backend/prisma/migrations' },
  datasource: process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : {},
})
