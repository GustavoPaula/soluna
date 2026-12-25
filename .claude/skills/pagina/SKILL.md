---
name: pagina
description: Cria páginas e funcionalidades do front-end do Soluna (apps/web/src/funcionalidades/<contexto>) no padrão pagina/logica/estilos/api, com rota, item de menu e testes. Use quando o usuário pedir para criar uma página, tela ou funcionalidade na web.
---

# Página

Para criar uma página, obtenha do usuário o objetivo, o endereço (rota), quem pode acessá-la (todos os usuários logados ou só ADMIN e SUPER) e as rotas da API que ela usa, com os dados enviados e recebidos. Confira essas rotas no backend (`apps/backend/src/**/*.rota.ts`) e nos casos de uso (`modulos/src`); se a API ainda não oferecer o que a tela precisa, diga isso antes de implementar e não invente rotas nem campos. Pergunte também se a página entra no menu e nos atalhos da página inicial.

Leia a funcionalidade de referência mais parecida com o pedido: `apps/web/src/funcionalidades/perfil/` (formulários) ou `apps/web/src/funcionalidades/usuarios/` (listagem paginada, modais e confirmação), além de `apps/web/src/app/rotas.tsx`, `apps/web/src/compartilhados/componentes/index.ts` e a seção "Web" do `docs/ARQUITETURA.md`.

Crie os arquivos em `apps/web/src/funcionalidades/<contexto>/`, com nomes em kebab-case e em português:

- `<nome>.api.ts`: tipos dos dados e uma função por rota da API, sempre com `requisitar<T>(caminho, { metodo, corpo, consulta })` de `@/compartilhados/api/cliente-http`. Nunca chame `fetch` direto (a exceção documentada é `GET /saude`). Sem JSX nem hooks.
- `<nome>.logica.ts`: hooks (`use...`) com o estado da tela, consultas e mutações do TanStack Query (chaves em um objeto `chaves<Contexto>`, invalidadas depois de cada alteração), formulários do react-hook-form e textos derivados. Sem JSX. Valide os campos com as regras do domínio de `@/compartilhados/validacao/regras-dominio` e leve o erro da API ao campo certo com `aplicarErroApi` (o erro geral sai em `erroGeral`). Transforme erro em texto só com `mensagemDeErro`. Confirme as ações com `useNotificar`.
- `<nome>.estilos.ts`: classes do Tailwind com o `tv` de `@/compartilhados/estilos/variantes`, em slots nomeados (`base`, `titulo`, `acoes`...). Use só os tokens semânticos (`primaria`, `superficie`, `texto-suave`, `borda`, `perigo`...), nunca cores em hexadecimal nem classes `dark:`.
- `<nome>.pagina.tsx`: `export default function Pagina<Nome>()`, só marcação. Chama os hooks da lógica, aplica os slots dos estilos e monta a tela com os componentes compartilhados (`CabecalhoPagina`, que também define o título da aba, `Cartao`, `Tabela`, `Campo`, `Selecao`, `Botao`, `Modal`, `Confirmacao`, `Alerta`, `Selo`, `Carregando`). Sem `className` com classes soltas, sem regra de negócio, sem chamada à API.
- Partes grandes da página (um modal, um formulário) viram `<parte>.componente.tsx` com a sua própria `<parte>.logica.ts`, como `cadastro-usuario.*` em `usuarios/`.

Registre a página em `apps/web/src/app/rotas.tsx` com `lazy(() => import(...))`, dentro de `RotaProtegida` e `LayoutPainel`; se for só para administradores, dentro de `RotaAdministrador` também. Se entrar no menu, acrescente o item em `apps/web/src/compartilhados/layouts/painel/itens-navegacao.ts` (com `somenteAdministrador` quando valer) e, se for o caso, em `atalhos` de `apps/web/src/funcionalidades/inicio/inicio.logica.ts`, com a mesma regra. Esconder na tela não protege nada: a API precisa recusar quem não pode.

Cuide da acessibilidade como as páginas existentes: todo campo com rótulo (os componentes já ligam rótulo, ajuda e erro), botões só com ícone com `aria-label`, tabelas com `legenda`, estados de carregamento e de erro com "Tentar novamente", e textos que não presumam o gênero da pessoa ("Usuário cadastrado: Ana." em vez de "Ana foi cadastrada"). Ícones novos entram como SVG em `apps/web/src/compartilhados/componentes/icone/icone.componente.tsx`.

Implemente testes em `apps/web/test/funcionalidades/<contexto>/<nome>.test.tsx`, renderizando `<Rotas />` com `renderizarComProvedores(..., { rota })` e simulando a API com o MSW (`servidorApi.use(...)`, `respostas` e `erroApi` de `@/test/suporte/respostas-api`). Um servidor simulado que guarda o estado em memória (como `servidorUsuarios` nos testes de usuários) deve copiar os objetos a cada teste. Cubra o que a página mostra, as ações, a validação sem chamar a API, os erros da API no lugar certo, o acesso por permissão e a falha ao carregar. Busque elementos por papel e nome acessível (`getByRole`). Siga as instruções de testes do `AGENTS.md`.

Ao terminar, execute `npm run typecheck` e `npm test` na raiz e `npm run build --workspace=@soluna/web`, confira a página no navegador (com o backend ou com a API simulada na página) e atualize o `docs/ARQUITETURA.md` se a página trouxer uma regra ou um padrão novo.
