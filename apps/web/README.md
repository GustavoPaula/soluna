# Web

Aplicação web do Soluna: React 19, React Router 7, Vite, Tailwind 3 e TanStack Query, com a identidade visual do Soluna sobre o layout do TailAdmin. A arquitetura está na seção "Web" do [`docs/ARQUITETURA.md`](../../docs/ARQUITETURA.md), e as decisões e o histórico estão no [plano do front-end](../../docs/PLANO-FRONTEND.md).

## Como rodar

1. Configure o `.env` da raiz conforme `.env.example`, inicie o PostgreSQL e aplique as migrações.
2. Execute `npm install` na raiz.
3. Execute `npm run dev` na raiz para iniciar backend e web, ou `npm run dev:web` para iniciar só a web.
4. Acesse o endereço informado pelo Vite. O proxy de desenvolvimento encaminha `/api` ao backend na porta de `PORTA` (3333 por padrão), removendo o prefixo.

Entre com um usuário ativo do banco. Sem o backend, a aplicação mostra "Servidor indisponível" e tenta de novo a cada 10 segundos.

Em produção, o servidor web ou o proxy reverso precisa encaminhar `/api` ao backend removendo o prefixo e servir o `index.html` em todas as rotas da aplicação.

## O que tem

- **Login** (`/login`), com a sessão restaurada pelo cookie de renovação ao abrir a aplicação; o token de acesso fica só em memória.
- **Início** (`/`): saudação, dados da conta e atalhos.
- **Meu perfil** (`/perfil`): alterar nome, e-mail e senha.
- **Usuários** (`/usuarios`, só SUPERVISOR e ADMIN): listar, cadastrar, trocar a permissão e desativar.
- Páginas de erro (404, 403, servidor indisponível, falha inesperada) e, em desenvolvimento, a vitrine dos componentes em `/vitrine`.

## Organização

```
src/
├── app/               entrada, rotas (páginas sob demanda) e provedores
├── funcionalidades/   uma pasta por assunto: autenticacao, inicio, perfil, usuarios, erros, vitrine
├── compartilhados/    cliente HTTP, componentes base, layouts, formulários, validação e o `tv`
├── estilos/           tema.css (as cores da marca, único lugar com valores de cor) e global.css
└── recursos/          fontes (os ícones são SVG em compartilhados/componentes/icone)
test/                  espelha src/; a API é simulada com o MSW
```

Cada página ou componente separa a marcação (`.pagina.tsx` / `.componente.tsx`), o estilo (`.estilos.ts`, com `tailwind-variants` e só tokens semânticos de cor), a lógica (`.logica.ts`, hooks sem JSX) e as chamadas à API (`.api.ts`). Para criar uma página, siga a skill [`pagina`](../../.claude/skills/pagina/SKILL.md).

## Como validar

Na raiz:

- `npm test --workspace=@soluna/web`: testes (Vitest, Testing Library e MSW).
- `npm run typecheck --workspace=@soluna/web`: tipos, incluindo os testes.
- `npm run build --workspace=@soluna/web`: build de produção em `dist/`.
