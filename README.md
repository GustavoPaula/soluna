# Soluna

Monorepo npm com Turborepo.

apps/backend: servidor HTTP.
apps/bd: Prisma e migrações.
apps/web: aplicação web; apps/mobile: futura aplicação.
modulos: domínio e testes.
tsconfig.json: configuração TypeScript compartilhada.

Execute npm install e configure o .env na raiz usando .env.example.

npm run dev inicia o backend e a aplicação web.
Para iniciar separadamente, use npm run dev:backend ou npm run dev:web. Mobile estará disponível quando tiver um script dev.
npm run dev:db inicia o PostgreSQL com Docker Compose.
npm run build compila, npm test executa os testes, npm run typecheck checa os tipos (incluindo os testes) e npm run start:backend inicia o backend compilado (depois do build).
Os testes de integração com o PostgreSQL rodam com TESTAR_POSTGRES=1 (veja docs/ARQUITETURA.md).
npm run prisma:generate gera o cliente e npm run prisma:migrate:up aplica migrações.

Consulte apps/web/README.md para mais detalhes da aplicação web.

A documentação de arquitetura está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).
