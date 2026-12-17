# Web

Aplicação React com Vite e componentes do TailAdmin. Para executá-la:

1. Configure o `.env` da raiz conforme `.env.example`, inicie o PostgreSQL e aplique as migrações.
2. Execute `npm install` na raiz.
3. Execute `npm run dev` para iniciar backend e web, ou `npm run dev:web` para iniciar apenas a web.
4. Acesse o endereço informado pelo Vite. O proxy de desenvolvimento encaminha `/api` ao backend na porta configurada em `PORTA` (3333 por padrão).

Use um usuário ativo do banco para entrar. O dashboard contém dados fictícios do template. Em produção, configure o servidor web ou proxy reverso para encaminhar `/api` ao backend removendo esse prefixo e servir `index.html` nas rotas da aplicação.

Para validar a aplicação, execute `npm run build --workspace=@soluna/web` e `npm test --workspace=@soluna/web`.
