# Soluna

Monorepo npm com Turborepo.

apps/backend: servidor HTTP.
apps/bd: Prisma e migrações.
apps/web e apps/mobile: futuras aplicações.
modulos: domínio e testes.
tsconfig.json: configuração TypeScript compartilhada.

Execute npm install e configure o .env na raiz usando .env.example.

npm run dev inicia os workspaces com script dev; atualmente, o backend.
Para iniciar separadamente, use npm run dev:backend, npm run dev:web ou npm run dev:mobile. Web e mobile estarão disponíveis quando seus workspaces tiverem um script dev.
npm run dev:db inicia o PostgreSQL com Docker Compose.
npm run build compila e npm test executa os testes.
npm run prisma:generate gera o cliente e npm run prisma:migrate:up aplica migrações.

Quando apps/web tiver package.json e script dev, npm run dev iniciará backend e web juntos. Para iniciar apenas o backend, use npm run dev:backend.

A documentação de arquitetura está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).
