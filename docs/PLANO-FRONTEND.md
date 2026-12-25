# Plano de ação — front-end (`apps/web`)

> **Permissões renomeadas em 25/12/2026:** neste documento, `SUPER` corresponde ao atual `ADMIN`, e `ADMIN` (administrador) ao atual `SUPERVISOR`.

> **Status: concluído.** F1 a F5 em 18/12/2026; F6 a F11 em 25/12/2026. O que ficou de fora está em "Perguntas em aberto", no fim deste documento.

Objetivo: transformar o `apps/web` (hoje um protótipo com login e um dashboard de dados fictícios em um único `App.tsx`) na aplicação web do Soluna, usando o TailAdmin como base visual com a identidade do Soluna, cobrindo tudo o que a API já oferece (sessão, perfil e gestão de usuários) e separando **lógica**, **página (marcação)** e **estilo** em arquivos distintos.

Cada tarefa é entregue em **um commit** (Conventional Commits, escopo `web`), com testes cuja descrição começa com "Deve", e com `npm test`, `npm run typecheck` e `npm run build` passando na raiz.

## Situação atual

- `apps/web`: React 18, React Router 7, Vite 4, Tailwind 3, ApexCharts. Tudo em [`App.tsx`](../apps/web/src/App.tsx) (login, dashboard, guarda de rotas, renovação a cada 14 min) e [`sessao.ts`](../apps/web/src/sessao.ts) (cliente da API).
- `src/components/`: 9 componentes do TailAdmin em `.jsx` com dados fictícios.
- O `accessToken` devolvido pela API é descartado: nenhuma rota protegida (perfil, usuários) é chamada ainda.
- Classes Tailwind escritas direto no JSX, com as cores originais do TailAdmin (`primary: #3C50E0`).
- Versões desalinhadas: o `apps/web` usa Vite 4 e `@vitejs/plugin-react` 3, enquanto o Vitest 5 da raiz traz o Vite 8.
- `tailadmin-template/` (TailAdmin React **Pro** 1.0.5, ~280 arquivos, JSX) está na raiz, fora do Git.

## Arquitetura proposta

### Princípio: três papéis, três arquivos

| Papel | Sufixo | Pode | Não pode |
| --- | --- | --- | --- |
| **Lógica** | `.logica.ts` (hook `useXxx`) | estado, efeitos, handlers, chamar `.api.ts`, traduzir erros, validar | JSX, classes CSS |
| **Página / componente (marcação)** | `.pagina.tsx` / `.componente.tsx` | JSX, acessibilidade, chamar **um** hook de lógica, compor componentes | `fetch`, regras, `useState` de regra, strings de classe longas |
| **Estilo** | `.estilos.ts` | classes Tailwind organizadas por parte e por variante (`tailwind-variants`) | lógica, JSX |
| Acesso à API | `.api.ts` | chamar o cliente HTTP, tipar entrada e saída | estado de tela |

Exemplo — tela de login:

```
funcionalidades/autenticacao/login/
├── login.pagina.tsx     ← só marcação: <form>, <Campo>, <Botao>, <Alerta>
├── login.logica.ts      ← useLogin(): campos, enviar(), erro, enviando
└── login.estilos.ts     ← estilosLogin = tv({ slots: { painel, marca, formulario, ... } })
```

```tsx
// login.pagina.tsx
export function PaginaLogin() {
  const { campos, erro, enviando, enviar } = useLogin()
  const s = estilosLogin()
  return <main className={s.pagina()}>…</main>
}
```

A **identidade visual** não fica nos `.estilos.ts`: eles usam só **tokens semânticos** (`primaria`, `superficie`, `texto-suave`, `borda`, `perigo`...) definidos uma vez em `tailwind.config` e em variáveis CSS (`--cor-primaria`), o que permite trocar a marca (ou, no futuro, ligar um tema escuro) sem tocar nas telas.

### Estrutura de pastas

Por funcionalidade, espelhando os contextos do domínio e do backend (`autenticacao`, `usuarios`, `sessoes`):

```
apps/web/src/
├── app/
│   ├── main.tsx                 ponto de entrada
│   ├── rotas.tsx                tabela de rotas (lazy por página)
│   └── provedores.tsx           Router, QueryClient, Sessão, Notificações
├── compartilhados/
│   ├── api/
│   │   ├── cliente-http.ts      fetch + Bearer + renovação automática em 401
│   │   ├── erro-api.ts          ErroApi { status, codigo, mensagem }
│   │   └── mensagens-erro.ts    codigo da API → texto para a pessoa
│   ├── componentes/             UI base vinda do TailAdmin, cada um com .componente.tsx + .estilos.ts
│   │   ├── botao/  campo/  alerta/  cartao/  tabela/  modal/  selo/  menu-suspenso/  carregando/
│   ├── layouts/
│   │   ├── painel/              barra lateral, cabeçalho, menu do usuário (logica / componente / estilos)
│   │   └── autenticacao/        layout das telas públicas
│   └── utilitarios/             formatar-data.ts, ...
├── funcionalidades/
│   ├── autenticacao/
│   │   ├── autenticacao.api.ts  login, renovar, logout
│   │   ├── sessao.logica.ts     estado da sessão, usuário logado, permissão; sessao.componente.tsx (provedor)
│   │   ├── rotas-sessao.componente.tsx     RotaProtegida, RotaPublica, RotaAdministrador
│   │   └── login/               .pagina / .logica / .estilos
│   ├── perfil/                  meus dados, alterar nome, e-mail e senha
│   ├── usuarios/                listagem, cadastro, permissão, desativação (ADMIN/SUPER)
│   ├── inicio/                  página inicial após o login
│   └── erros/                   404, 403, servidor indisponível
├── estilos/
│   ├── global.css               @tailwind, fontes, base, CSS de bibliotecas
│   └── tema.css                 variáveis CSS dos tokens (só tema claro por enquanto)
└── recursos/                    logo, ícones, fontes, imagens
apps/web/test/                   espelha src/ (ex.: test/funcionalidades/autenticacao/login.logica.test.ts)
```

Alias `@/` para `src`, como nos outros pacotes.

### Fluxo de dados

```
.pagina.tsx ──usa──▶ .logica.ts ──usa──▶ TanStack Query ──▶ .api.ts ──▶ cliente-http.ts ──▶ /api
                         │                                                   │
                         └── useSessao() ◀── sessao.logica.ts ◀──────────────┘ (token em memória, renovação)
```

- **Access token só em memória** (dentro do `cliente-http.ts`), nunca em `localStorage`; o refresh token continua no cookie `httpOnly`.
- Em `401 TOKEN_INVALIDO`, o cliente chama `renovar()` (já deduplicado e serializado entre abas) e repete a requisição **uma vez**; em `SESSAO_INVALIDA`, encerra a sessão e leva ao login.
- A renovação periódica de 14 minutos deixa de ser necessária com a renovação sob demanda (pode ficar como renovação antecipada antes de expirar).
- Permissão do usuário logado (`ADMIN`, `SUPER`, `MEMBRO`) vem de `GET /usuarios/perfil` e controla menu e rotas; a API continua sendo a barreira real.
- Erros da API (`{ codigo, mensagem }`) viram texto em português num único mapa (`mensagens-erro.ts`); os de campo (`EMAIL_INVALIDO`, `SENHA_ATUAL_INCORRETA`...) aparecem junto ao campo.

### Uso do template TailAdmin

- **Copiar sob demanda**, só o que for usado, convertendo para TypeScript, renomeando em português e separando marcação e estilo. Nada é importado direto de `tailadmin-template/`.
- O template é a versão **Pro** (paga): continua fora do Git, e o `tailadmin-template.zip` também.
- Os componentes de demonstração atuais (`CardOne`, `ChartOne`, `MapOne`...) saem quando a página inicial real existir.

### Testes

- Vitest + **Testing Library** + `jsdom` (ou `happy-dom`) + **MSW** para simular a API.
- `.logica.ts`: testados com `renderHook` — é onde estão as regras.
- `.pagina.tsx`: testes de comportamento (preencher, enviar, ver erro), não de classes CSS.
- `.estilos.ts`: sem teste (só classes).

## Decisões (recomendações)

| # | Decisão | Recomendação | Alternativas | Tarefa |
| --- | --- | --- | --- | --- |
| D1 | Como separar o estilo | **Confirmada:** `.estilos.ts` com `tailwind-variants` (variantes e partes tipadas, Tailwind continua gerando só o que é usado) | `.css` por componente com `@apply`; CSS Modules | F1, F3 |
| D2 | Estado vindo da API | **Confirmada:** TanStack Query (cache, carregando/erro, `useInfiniteQuery` para o cursor de usuários, invalidação após alterar) | `useEffect` + `useState` à mão | F4 |
| D3 | Formulários e validação | **Confirmada:** `react-hook-form`; validar conteúdo reaproveitando os objetos de valor de `@soluna/modulos` (`Email`, `Senha`, `NomeCompleto`) para não duplicar regras | só validação da API; Zod duplicando regras | F6 (login), F7 e F8 (objetos de valor) |
| D4 | Onde guardar o access token | Em memória, com renovação sob demanda | `localStorage` (exposto a XSS) | F4 |
| D5 | Versões | **Decidida na F1:** Vite 8, `@vitejs/plugin-react` 6 e React 19 | manter Vite 4 e React 18 | F1 |
| D6 | Template | Copiar e converter para TSX sob demanda; Pro fora do Git | importar o template inteiro | F3 |

## Ordem e dependências

```
F1 Fundação ─▶ F2 Identidade visual ─▶ F3 Componentes base ─▶ F5 Layout e rotas ─▶ F6 Login
                                                                    ▲                   │
F4 Cliente HTTP e sessão (depois de F1) ────────────────────────────┘                   ▼
                                               F7 Perfil ─┬─ F8 Usuários ─┬─ F9 Início ─▶ F10 Erros e acabamento ─▶ F11 Documentação
```

F4 pode ser feita em paralelo com F2 e F3 (não toca em estilos). F7, F8 e F9 são independentes entre si depois de F6.

---

## F1 — Fundação do pacote

- Criar a estrutura de pastas acima e o alias `@/`.
- Alinhar versões (D5) e instalar `tailwind-variants`, Testing Library, `jsdom` e MSW.
- `tsconfig.test.json` incluindo `test/` e script `typecheck` no pacote (o pipeline do Turborepo já chama `typecheck`).
- Mover `main.tsx` para `app/` e o CSS para `estilos/global.css`, sem mudar comportamento.

**Testes:** os atuais de sessão continuam passando com a nova configuração.
**Commit:** `chore(web): estruturar pastas, alinhar dependencias e configurar testes`

**Como foi feito:**
- D5 resolvida com **React 19**: a raiz do monorepo já instala o React 19 (dependência do Prisma Studio), e a Testing Library, instalada na raiz, carregaria essa cópia enquanto a aplicação usava o React 18 — duas cópias do React quebram os hooks nos testes. Vite 4 → 8 e `@vitejs/plugin-react` 3 → 6.
- `App.tsx` virou `app/aplicacao.tsx`, `sessao.ts` foi para `funcionalidades/autenticacao/`, os componentes de demonstração (com o mapa e as imagens) para `funcionalidades/inicio/demonstracao/`, a fonte e os ícones para `recursos/`. As pastas de `compartilhados/` nascem com as tarefas que as usam.
- O `tsconfig.json` passou a ter `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`, como os outros pacotes.
- `vitest.config.ts` reaproveita o `vite.config.ts`; ambiente `jsdom`; `test/configuracao.ts` liga o `jest-dom`, o MSW (`onUnhandledFrame: 'error'`, nome da opção no MSW 3) e a limpeza entre testes.
- Novos testes da tela atual, para proteger as próximas refatorações: Deve levar ao login quem abre o painel sem sessão; Deve informar e-mail ou senha inválidos quando o login é recusado; Deve oferecer nova tentativa quando o servidor não responde ao restaurar a sessão.
- O build avisa que o pacote JavaScript passa de 500 kB (ApexCharts e o mapa da demonstração); resolve-se com o carregamento sob demanda da F5 e a remoção da demonstração na F9.

## F2 — Identidade visual (tokens)

- Substituir a paleta do TailAdmin por tokens semânticos (`primaria`, `secundaria`, `superficie`, `fundo`, `texto`, `texto-suave`, `borda`, `sucesso`, `alerta`, `perigo`) em variáveis CSS (`estilos/tema.css`) ligadas ao `tailwind.config`.
- Fonte, logotipo, favicon, raio das bordas e sombras do Soluna.
- Tema escuro (classe `dark`), se confirmado.
- Remover do `tailwind.config` o que não for usado (a lista de espaçamentos e animações do template é enorme).

**Pronto quando:** nenhuma cor em hexadecimal aparece fora de `tema.css`.
**Commit:** `feat(web): aplicar identidade visual do soluna`

**Como foi feito:**
- Paleta definida em 18/12/2026, com a regra 60-30-10 (60% neutros, 30% institucional, 10% Kiwi):

  | Token | Claro | Escuro | Uso |
  | --- | --- | --- | --- |
  | `primaria` | `#08291E` Verde Floresta Profundo | `#051B14` | navegação, cabeçalhos, cards de resumo |
  | `secundaria` | `#0F523C` Verde Esmeralda | `#0F523C` | bordas de destaque, degradês, item ativo do menu |
  | `destaque` | `#8BC34A` Verde Kiwi | `#8BC34A` | botões de confirmação, ícones ativos; **nunca como cor de texto** (contraste 2,1:1 sobre branco) |
  | `suave` | `#E6F4EF` Verde Água Pálido | `#0F523C` | alertas positivos, tags, realces |
  | `realce` | `#0F523C` | `#8BC34A` | texto de destaque, links, borda de foco (o Esmeralda some sobre a superfície escura) |
  | `fundo` | `#F8FAF9` | `#08291E` | fundo da página |
  | `superficie` | `#FFFFFF` | `#0D3528` | cards e blocos de dados |
  | `borda` | `#DCE5E0` | `#1A4A3A` | bordas e divisórias (decorativas) |
  | `borda-controle` | `#88938E` | — | contorno de campos e seleções (3:1, F10) |
  | `texto` / `texto-suave` | `#111815` / `#5C6B64` | `#E6F4EF` / `#9DB3A9` | texto principal / legendas e rótulos |
  | `sobre-*` | — | — | texto sobre `primaria`, `destaque` (sempre `#08291E`) e `suave` |
  | `sucesso`, `alerta`, `perigo`, `informacao` | `#397822`, `#AB4F09`, `#BE382B`, `#1F6EA6` | `#8BC34A`, `#F5B041`, `#F07167`, `#7DB9E8` | situações; pelo menos 4,5:1 sobre a superfície e sobre o próprio tom a 10% (selos e alertas). Escurecidas na F10 a partir de `#3B7D23`, `#B45309`, `#C0392B`, `#1F6FA8` |

  `borda`, o tema escuro e as cores de situação não vieram na paleta: foram derivados dela e podem ser ajustados só em `tema.css`.
- As variáveis guardam canais RGB (`--cor-primaria: 8 41 30`), e o `tailwind.config` só aponta para elas, aceitando opacidade (`bg-destaque/90`). Com isso, as telas não precisam de `dark:` para cores.
- **Tema escuro (suspenso — ver abaixo):** um script no `index.html` aplicava a classe `dark` antes da primeira pintura, segundo `localStorage['soluna-tema']` (`claro` ou `escuro`) ou, sem ela, segundo o sistema. 
- **Atualização (18/12/2026): só tema claro por enquanto.** O bloco `.dark` do `tema.css`, o script do `index.html` e a troca de tema da vitrine foram removidos. A coluna "Escuro" da tabela acima e o valor escuro de `sobre-perigo` (`#08291E`, F3) ficam como referência; o código completo está no commit `6888e35`. Para reativar: devolver o bloco `.dark` (com um valor para cada token), o script e o teste dos dois temas, e incluir a troca de tema na F5. O `darkMode: 'class'` continua no `tailwind.config` para as classes `dark:` da demonstração não seguirem o sistema.
- Fonte Satoshi mantida. Ainda não há logotipo: a marca é o texto "Soluna" com o ponto em Kiwi, e o favicon (`public/favicon.svg`, sol e lua em Kiwi sobre Floresta) é provisório.
- `tailwind.config` enxuto: só os tokens, as medidas usadas pelo código e as sombras `padrao` e `cartao`; tamanhos de título renomeados para `titulo-lg|md|sm`. O `global.css` perdeu o CSS de bibliotecas que o projeto não instala (flatpickr, swiper, datatables), e os ícones que só ele usava foram apagados. O CSS final caiu de 37,7 kB para 20,3 kB.
- Os componentes de demonstração também passaram aos tokens, e os gráficos usam verdes da marca; são a única exceção à regra do hexadecimal (opções do ApexCharts), até a F9.
- Testes: Deve definir no tema toda cor usada pelo Tailwind (antes, nos dois temas); Deve manter as cores em hexadecimal só no tema.
- Para a F3: o `tailwind-variants` resolve conflitos de classes pelas regras do Tailwind 4 e trata classes desconhecidas como `text-titulo-md` como cor, o que conflitaria com `text-texto`. Configurar o `twMergeConfig` com os tamanhos de título ao criar os primeiros `.estilos.ts`.

## F3 — Componentes base (a partir do TailAdmin)

- `Botao` (primário, secundário, perigo, carregando), `Campo` (rótulo, erro, ajuda; texto, e-mail, senha com mostrar/ocultar), `Selecao`, `Alerta`, `Cartao`, `Tabela`, `Modal` (com foco preso e `Esc`), `Confirmacao`, `Selo` (permissão/situação), `MenuSuspenso`, `Carregando`, `Notificacao` (toast).
- Cada um com `.componente.tsx` + `.estilos.ts`; lógica própria (ex.: modal) em `.logica.ts`.

**Testes:** Deve associar a mensagem de erro ao campo (`aria-describedby`); Deve fechar o modal com Esc; Deve desabilitar o botão enquanto carrega.
**Commit:** `feat(web): criar componentes base a partir do tailadmin`

**Como foi feito:**
- Componentes em `src/compartilhados/componentes/<nome>/`, exportados por `compartilhados/componentes/index.ts`: `Botao`, `Carregando`, `Selo`, `Alerta`, `Cartao` (variante `institucional` para cards de resumo), `Campo`, `CampoSenha`, `Selecao`, `Tabela` (genérica, com `<caption>` e mensagem de vazio), `Modal`, `Confirmacao`, `MenuSuspenso` e `ProvedorNotificacoes` com `useNotificar()`. Inspirados no visual do TailAdmin, mas escritos do zero em TSX: os do template são telas de demonstração sem comportamento de acessibilidade.
- Lógica separada onde existe: `campo.logica.ts` (ids de rótulo, ajuda e erro; mostrar senha), `modal.logica.ts` (foco inicial, Tab preso, Esc, clique no fundo, rolagem travada, foco devolvido), `menu-suspenso.logica.ts` (padrão WAI-ARIA de menu: setas, Home, End, Esc, clique fora) e `notificacoes.logica.ts` (fila com tempo de vida e contexto).
- `compartilhados/estilos/variantes.ts` exporta o `tv` do projeto (e `combinarClasses`), configurado com os nomes próprios do `tailwind.config`: sem isso, `text-titulo-md` seria tratado como cor e descartaria `text-texto`. Todo `.estilos.ts` importa o `tv` daí, não de `tailwind-variants`.
- `Campo`, `CampoSenha` e `Selecao` repassam `ref` e atributos ao controle (React 19), prontos para o `register` do `react-hook-form`. O `Botao` usa `type="button"` por padrão.
- No modal, `data-foco-inicial` escolhe o elemento focado ao abrir; a `Confirmacao` usa isso para começar em "Cancelar".
- Novo token `sobre-perigo` (branco no claro, Floresta no escuro): branco sobre o vermelho do tema escuro tem contraste de 2,9:1. No menu, o item perigoso em foco fica com fundo vermelho cheio, pelo mesmo motivo.
- `html { scrollbar-gutter: stable }`: a página não pula para o lado quando o modal trava a rolagem.
- `main.tsx` passou a usar `StrictMode` (efeitos rodam duas vezes em desenvolvimento, o que expõe efeitos sem limpeza) e `ProvedorNotificacoes`.
- **Vitrine** em `/vitrine` (`funcionalidades/vitrine/`), só em desenvolvimento (`import.meta.env.DEV` com `lazy`; fica fora do build): mostra todos os componentes. Conferida no tema claro (e, antes da suspensão, no escuro).
- Testes (25 novos): botão carregando e `type` padrão; erro e ajuda associados ao campo; `ref` repassada; mostrar e ocultar senha; opções da seleção; papel do alerta; linhas e vazio da tabela; Esc, Tab preso, foco devolvido e clique no fundo do modal; foco inicial e bloqueio da confirmação; setas, Esc, clique fora e seleção no menu; tempo, fechamento e provedor obrigatório das notificações; regras do `tv`.
- O JavaScript de produção cresceu de 982 kB para 1.068 kB (o motor de combinação de classes do `tailwind-variants` e os componentes); a divisão por página na F5 e a saída da demonstração na F9 reduzem o pacote inicial.

## F4 — Cliente HTTP e sessão

- `cliente-http.ts`: prefixo `/api`, `Authorization: Bearer`, `ErroApi` com `codigo`, renovação e repetição única em `401 TOKEN_INVALIDO`, saída da sessão em `SESSAO_INVALIDA`.
- `autenticacao.api.ts` (login, renovar, logout) a partir do `sessao.ts` atual.
- `sessao.contexto.tsx`: restaura a sessão ao abrir, guarda o perfil (`GET /usuarios/perfil`) e expõe `useSessao()` com `usuario`, `ehAdmin`, `entrar`, `sair`.
- `mensagens-erro.ts` com todos os códigos da API.
- `QueryClient` em `provedores.tsx`.

**Testes:** Deve enviar o token de acesso nas rotas protegidas; Deve renovar e repetir uma única vez quando o token expira; Deve encerrar a sessão quando a renovação é recusada; Deve traduzir o código de erro da API para a mensagem exibida.
**Commit:** `feat(web): adicionar cliente http com renovacao automatica da sessao`

**Como foi feito:**
- `compartilhados/api/cliente-http.ts`: `requisitar<T>(caminho, { metodo, corpo, consulta, publica })`. O token de acesso fica numa variável do módulo (nunca em `localStorage`). Em `401 TOKEN_INVALIDO` renova e repete **uma** vez; em `SESSAO_INVALIDA`, renovação recusada ou novo 401 após renovar, avisa os ouvintes de `aoEncerrarSessao`. Rotas `publica` (login, renovar, logout) não mandam `Authorization` nem renovam. A renovação continua deduplicada e serializada entre abas com `navigator.locks` (`comTravaDeSessao`).
- `erro-api.ts`: `ErroApi { status, codigo, message, tentarEmSegundos }`; status 0 e código `SEM_CONEXAO` quando o servidor não responde; `tentarEmSegundos` vem do cabeçalho `retry-after`.
- `mensagens-erro.ts`: `mensagemDeErro(erro)` dá o texto da tela. Textos próprios para credenciais, sessão expirada, acesso negado, muitas tentativas (com o tempo: "Tente novamente em 50 segundos"), dados inválidos, erro interno e sem conexão; nos demais códigos usa a mensagem do domínio (já em português), com ponto final; códigos técnicos (hashes, datas de sessão, ids) e erros que não são da API viram uma mensagem genérica. Os códigos não foram importados de `@soluna/modulos` porque o pacote é CommonJS compilado e o Vite não o pré-processa por estar ligado no monorepo — ver a decisão D3 na F6.
- `funcionalidades/autenticacao/autenticacao.api.ts` (`entrar`, `restaurarSessao`, `sair`) e `funcionalidades/perfil/perfil.api.ts` (`buscarPerfil`, tipos `PerfilUsuario` e `Permissao`). O antigo `sessao.ts` foi removido.
- Sessão: `sessao.logica.ts` (`useSessao()`, `ehAdministrador`, `chavesSessao`) e `sessao.componente.tsx` (`ProvedorSessao`). Estados `verificando`, `autenticada`, `encerrada` e `indisponivel`. O perfil é uma consulta do TanStack Query (`['sessao', 'perfil']`, válida por 5 minutos), carregada no `entrar` antes de mudar o estado; a F7 atualiza essa chave ao alterar o perfil. Sair ou perder a sessão limpa todo o cache de consultas.
- A renovação a cada 14 minutos saiu: o token passa a ser renovado sob demanda, quando a API o recusa.
- `app/cliente-consultas.ts`: o `QueryClient` repete só falhas passageiras (sem conexão ou 5xx, até 2 vezes); 4xx não se repetem. `app/provedores.tsx`: consultas, notificações e sessão; o roteador fica por fora (`BrowserRouter` no `main.tsx`, `MemoryRouter` nos testes).
- O `aplicacao.tsx` usa `useSessao()` e mostra o nome de quem está logado no cabeçalho; continua provisório até a F5 e a F6.
- Testes (21 novos, no lugar dos 3 do antigo `sessao.ts`): cliente HTTP (token enviado, renovação com repetição única, renovação compartilhada, encerramento por renovação recusada e por sessão revogada, código e mensagem do erro, `retry-after`, sem conexão, consulta sem parâmetros vazios), mensagens de erro, API de autenticação e sessão (restaurar, sem sessão, indisponível e nova tentativa, entrar e sair, revogação durante o uso, administradores). Apoio em `test/suporte/`: `provedores-teste.tsx` e `respostas-api.ts`.
- Conferido no navegador com o backend real: abrir sem sessão faz **uma** renovação (o `StrictMode` roda o efeito duas vezes, a renovação compartilhada junta as chamadas) e leva ao login; credenciais erradas; servidor desligado e "Tentar novamente"; limite de tentativas com o tempo do `retry-after` passando pelo proxy do Vite. O caminho com sessão válida (perfil, renovação, sair) ficou coberto pelos testes, sem conferência manual.

## F5 — Layouts e rotas

- `LayoutPainel` (barra lateral recolhível, cabeçalho, menu do usuário com "Meu perfil" e "Sair") e `LayoutAutenticacao`, a partir do `DefaultLayout`, `Sidebar`, `Header` e `DropdownUser` do template.
- `rotas.tsx` com carregamento sob demanda e `RotaProtegida` (sessão) / `RotaAdministrador` (ADMIN ou SUPER).
- Menu montado a partir de uma lista de itens com a permissão exigida.

**Testes:** Deve levar ao login quem não tem sessão; Deve esconder o menu de usuários de quem é MEMBRO; Deve mostrar a página 403 para MEMBRO em rota de administrador.
**Commit:** `feat(web): criar layouts do painel e rotas protegidas`

**Como foi feito:**
- `app/rotas.tsx`: tabela de rotas. Cada página é carregada sob demanda (`lazy`, um arquivo JS por página); os layouts e as guardas ficam no pacote principal, que caiu de 1.104 kB para 398 kB porque a demonstração com gráficos e mapa só baixa na página inicial. A vitrine saiu do `main.tsx` para cá (continua só em desenvolvimento). O `aplicacao.tsx` foi removido.
- Guardas em `funcionalidades/autenticacao/rotas-sessao.componente.tsx`: `RotaProtegida` (sem sessão → `/login`), `RotaPublica` (login; com sessão → `/`) e `RotaAdministrador` (MEMBRO vê "Acesso negado" no próprio painel, sem mudar o endereço). Enquanto a sessão é verificada aparece "Verificando sua sessão..."; servidor fora do ar mostra "Servidor indisponível" com "Tentar novamente".
- `compartilhados/layouts/painel/`: barra lateral fixa em telas grandes e gaveta no celular (botão "Abrir menu", fecha com Esc, clique fora ou ao escolher um item; fechada, não existe no DOM e não recebe foco), link "Pular para o conteúdo", cabeçalho com a marca no celular e o menu da conta (iniciais + nome; "Meu perfil" e "Sair"; erro ao sair vira notificação). O menu vem de `itens-navegacao.ts` (`somenteAdministrador`), filtrado por `itensVisiveis`. Cada layout tem o próprio `Suspense`, então a barra e o cabeçalho ficam enquanto a página carrega.
- `compartilhados/layouts/autenticacao/`: painel da marca + `<Outlet/>`. O login foi para `funcionalidades/autenticacao/login/` (pagina/logica/estilos, já com `Campo`, `CampoSenha`, `Alerta` e `Botao`); a F6 troca a lógica pelo react-hook-form e acrescenta a volta à página pedida.
- Componentes novos: `Icone` (traços dos Heroicons; só os que usamos), `CabecalhoPagina` (`h1`, descrição, ações) e `TelaMensagem` (404, 403, servidor indisponível); `useTituloDocumento` põe "<página> | Soluna" na aba.
- Páginas provisórias "em construção" para `/perfil` (F7) e `/usuarios` (F8); `/` mostra a demonstração até a F9; endereço desconhecido mostra 404 dentro do painel.
- O `react-apexcharts` 1.4 (CommonJS antigo) chegava ao Vite 8 como objeto e quebrava a demonstração; os três gráficos agora usam `moduloApexChart.default ?? moduloApexChart`. O problema já existia, mas só apareceu ao abrir o painel no navegador.
- `tsconfig.test.json` mapeia `react` e `react-dom` para os tipos da web: a raiz tem `@types/react` 18 (do Prisma Studio) e a Testing Library o pegava.
- Testes (15 novos, no lugar dos 3 da tela provisória): rotas (login sem sessão, início com sessão, entrar pelo login, credenciais recusadas, servidor indisponível, menu por permissão, acesso negado, usuários para administradores, 404, perfil e sair pelo menu, falha ao sair) e layout (iniciais, filtro do menu, gaveta com Esc, item ativo). A página inicial é simulada nos testes de rotas, porque os gráficos da demonstração não rodam no jsdom.
- Conferido no navegador sem senha: com o backend desligado, as respostas da API foram simuladas na página antes de "Tentar novamente". Vistos painel em tela grande e celular (gaveta), menu da conta, página inicial com a demonstração, 404 e sair até o login. A visão de MEMBRO ficou só nos testes.

## F6 — Login

- Refazer a tela no padrão pagina/logica/estilos com o visual do Soluna.
- Mensagens para `CREDENCIAIS_INVALIDAS`, `MUITAS_TENTATIVAS` (usando o `retry-after`) e servidor indisponível.
- Voltar para a página que a pessoa tentou abrir antes do login.

**Testes:** Deve mostrar "E-mail ou senha inválidos" para credenciais recusadas; Deve informar quanto tempo esperar após muitas tentativas; Deve voltar para a página pedida depois de entrar.
**Commit:** `feat(web): refazer tela de login no padrao da aplicacao`

**Como foi feito:**
- `login.logica.ts` com `react-hook-form` (`useLogin`): e-mail obrigatório e em formato válido (sem espaços nas pontas), senha obrigatória; o formulário usa `noValidate`, então as mensagens são as nossas, no campo (`aria-invalid` + descrição), com foco no primeiro campo inválido. O login não precisou dos objetos de valor do domínio (D3): a API só diz se as credenciais valem, e checar regras de senha no login revelaria a regra a quem tenta adivinhar. A questão de importar `@soluna/modulos` (CommonJS) no Vite fica para a F7.
- Erro da API vira `Alerta` acima do botão (`mensagemDeErro`): "E-mail ou senha inválidos.", "Muitas tentativas. Tente novamente em 50 segundos." ou "Não foi possível conectar ao servidor...". Depois de um erro, a senha é limpa e recebe o foco; o e-mail fica.
- `cliente-http.ts`: 502, 503 ou 504 sem o corpo da API (resposta do proxy com o backend desligado) agora viram `SEM_CONEXAO`, em vez da mensagem genérica.
- Volta à página pedida: a `RotaProtegida` passa `{ de: { pathname, search, hash } }` no estado da navegação; a `RotaPublica`, ao ver a sessão autenticada, vai para `destinoAposLogin(estado)` (`destino-login.ts`), que só aceita caminho interno e nunca volta ao `/login`. Como o destino vem do estado, e não de `?redirect=` na URL, não há redirecionamento aberto. A lógica do login não navega: quem decide é a `RotaPublica`.
- A sessão expõe `motivoEncerramento` (`saida` ou `expirada`): quem sai pelo menu volta ao login sem página lembrada (outra pessoa pode entrar a seguir); quando o servidor encerra a sessão durante o uso, o login mostra "Sua sessão expirou. Entre novamente para continuar." e, ao entrar, volta à mesma página.
- Testes (12 novos; os 2 de login que estavam nas rotas vieram para cá): campos obrigatórios sem chamar a API, e-mail inválido, e-mail sem espaços, credenciais recusadas com senha limpa, muitas tentativas, servidor indisponível, volta à página pedida, sem volta depois de sair, aviso de sessão expirada, proxy sem resposta da API no cliente HTTP e `destinoAposLogin` (interno, externo, `/login`).
- Conferido no navegador com o backend real: `/usuarios` sem sessão leva ao login; validação dos campos; credenciais erradas; backend desligado durante o login. O retorno à página após um login válido ficou só nos testes (sem senha para entrar).

## F7 — Meu perfil

- Ver os próprios dados; alterar nome; alterar e-mail (pede a senha atual); alterar senha (senha atual + nova + confirmação), avisando que as outras sessões serão encerradas.

**Testes:** Deve atualizar o nome exibido no cabeçalho após alterar; Deve mostrar o erro no campo de senha atual quando a API responde `SENHA_ATUAL_INCORRETA`; Deve exigir que a confirmação seja igual à nova senha.
**Commit:** `feat(web): adicionar pagina de perfil`

**Como foi feito:**
- **Regras do domínio na web (D3):** `compartilhados/validacao/regras-dominio.ts` é o único arquivo que importa `@soluna/modulos` (`Email`, `NomeCompleto`, `Senha`, do pacote compilado) e expõe `validarNomeCompleto`, `validarEmail` e `validarSenha` no formato do `validate` do react-hook-form, com a mensagem do domínio e ponto final. A web passou a depender de `@soluna/modulos`, então o Turborepo compila o domínio antes do `dev`, dos testes e do build da web.
  - Vite: `optimizeDeps.include` lista cada arquivo do domínio importado (sem isso, em desenvolvimento o navegador recebia o CommonJS cru). No build e no Vitest funciona sem ajuste. Novo arquivo do domínio na web → acrescentar à lista. Mudou o domínio com o Vite aberto → `npm run build -w @soluna/modulos` e reiniciar o Vite com `--force`.
  - `Senha` usava `Buffer.byteLength` (só existe no Node); passou a `new TextEncoder().encode(senha).length`, que dá o mesmo número de bytes no Node e no navegador. Os 230 testes do domínio continuam passando.
  - Conferido no navegador em desenvolvimento e no build de produção (`vite preview`).
- `perfil.api.ts`: `alterarNome`, `alterarEmail` e `alterarSenha` (todas 204) e `rotulosPermissao` (Superusuário, Administrador, Membro).
- `perfil.logica.ts`: um hook por formulário, com `useMutation`. Depois de alterar nome ou e-mail, invalida `['sessao', 'perfil']` e o cabeçalho e os dados mostram o valor novo; sucesso vira notificação.
  - Nome: começa com o nome atual e só deixa salvar depois de alterado.
  - E-mail: novo e-mail (regra do domínio; igual ao atual é recusado na tela) e senha atual; o formulário é limpo depois de salvar.
  - Senha: senha atual, nova (regra do domínio; igual à atual é recusada) e confirmação igual à nova; aviso de que as outras sessões serão encerradas (o servidor revoga as demais e mantém a atual).
- `compartilhados/formularios/erros-formulario.ts`: `aplicarErroApi(formulario, erro, campoDoCodigo)` põe o erro da API no campo certo, com foco (`SENHA_ATUAL_INCORRETA` → "Senha atual", `EMAIL_*` → "Novo e-mail", `NOME_*`, `SENHA_*`); sem campo, vira erro geral do formulário (`Alerta`). A F8 reaproveita.
- Página: "Dados da conta" (nome, e-mail, permissão) e os três formulários em `Cartao`, em duas colunas a partir de `xl`.
- Testes (15 novos): regras do domínio na web (nome, e-mail, senha com o limite de 72 bytes) e a página (dados, nome no cabeçalho após alterar, botão só com nome alterado, nome sem sobrenome sem chamar a API, alterar e-mail, `SENHA_ATUAL_INCORRETA` no campo, e-mail já cadastrado no campo, e-mail igual ou inválido, confirmação diferente, regras da nova senha, alterar senha, erro geral).
- Conferido no navegador com a API simulada na página: dados, troca de nome refletida no cabeçalho e a regra de 72 bytes da senha rodando no navegador.

## F8 — Gestão de usuários (ADMIN/SUPER)

- Listagem com paginação por cursor ("carregar mais"), selos de permissão e situação.
- Cadastrar usuário (nome, e-mail, senha inicial, permissão ADMIN/MEMBRO).
- Alterar permissão e desativar (com confirmação); ações bloqueadas para o SUPER e para usuários desativados, como na API.

**Testes:** Deve carregar a próxima página usando o cursor recebido; Deve oferecer só ADMIN e MEMBRO no cadastro; Deve pedir confirmação antes de desativar; Deve atualizar a lista após alterar a permissão.
**Commit:** `feat(web): adicionar gestao de usuarios`

**Como foi feito:**
- **Diferença em relação ao plano:** a listagem da API (`GET /usuarios`) só traz usuários ativos e não informa a situação. Por isso não há selo de situação nem ações bloqueadas para desativados: quem é desativado sai da lista. Se um dia a API listar desativados (para reativar, por exemplo), entra o selo.
- `usuarios.api.ts`: `listarUsuarios(cursor)` (20 por página), `cadastrarUsuario`, `alterarPermissao`, `desativarUsuario`; `PERMISSOES_ATRIBUIVEIS` = ADMIN e MEMBRO (a SUPER só existe por migração).
- Listagem: `useInfiniteQuery` (`['usuarios', 'lista']`) com o `proximoCursor` da resposta; "Carregar mais" enquanto `temProximaPagina`; erro ao carregar a lista com "Tentar novamente" e erro ao carregar mais acima do botão. Colunas: nome (com o selo "Você" na própria conta), e-mail, permissão por extenso e ações.
- Ações por linha num `MenuSuspenso` ("Ações para <nome>"): "Alterar permissão" e "Desativar". O SUPER aparece como "Protegido" (a API recusa com `SUPER_PROTEGIDO`). A própria conta aparece como "Sua conta" e também fica sem ações, para ninguém se rebaixar ou se desativar por engano. **A API hoje não impede isso**: a regra é só da interface (`podeGerenciar`).
- Cadastro em `Modal` (`cadastro-usuario.*`): nome, e-mail, senha inicial e permissão (só Administrador e Membro, Membro já escolhido), com as regras do domínio; `EMAIL_JA_CADASTRADO` e os demais erros de campo vão para o campo certo (`aplicarErroApi`).
- Alterar permissão em `Modal` (`alterar-permissao.*`): só deixa salvar se a permissão mudou; erro da API (usuário desativado ou removido por outra pessoa) aparece no modal e a lista é recarregada.
- Desativar com `Confirmacao` perigosa, explicando que a pessoa não entra mais, que as sessões dela são encerradas e que a aplicação ainda não reativa usuários. Depois de cada ação, a lista inteira é recarregada e uma notificação confirma ("Usuário cadastrado: …", "Permissão de … alterada para …", "Usuário desativado: …"; sem presumir o gênero).
- Testes (11 novos): lista com permissões e sem ações para o SUPER e a própria conta, próxima página pelo cursor, só ADMIN e MEMBRO no cadastro, cadastrar e ver na lista, validação do domínio sem chamar a API, e-mail já cadastrado no campo, lista atualizada após alterar a permissão, erro no modal com recarga da lista, confirmação antes de desativar (cancelar e confirmar), nova tentativa quando a lista falha e `podeGerenciar`. O servidor simulado guarda os usuários em memória e copia os objetos a cada teste (uma cópia rasa fazia a permissão alterada vazar para o teste seguinte).
- Conferido no navegador com a API simulada na página: tabela, "Carregar mais", validação do cadastro, confirmação e desativação.

## F9 — Página inicial

- Substituir o dashboard fictício pelo conteúdo definido (ver perguntas). Remover `components/` de demonstração e dependências que deixarem de ser usadas (ApexCharts, jsvectormap).

**Commit:** `feat(web): substituir dashboard de demonstracao pela pagina inicial`

**Como foi feito:**
- Sem dados de negócio na API, a página inicial é uma tela de boas-vindas: saudação pela hora e pelo primeiro nome ("Boa tarde, Ana") com a data por extenso, um cartão institucional "Boas-vindas ao Soluna", o cartão "Sua conta" (e-mail de acesso e permissão) e a lista "Atalhos".
- `inicio.logica.ts`: `saudacao(hora)` (5h–11h bom dia, 12h–17h boa tarde, o resto boa noite), `primeiroNome`, `dataPorExtenso` (`Intl`, pt-BR, inicial maiúscula) e `atalhos`, filtrados como o menu (`somenteAdministrador`). Hoje: "Meu perfil" para todos e "Usuários" para ADMIN e SUPER; cada módulo novo entra aqui e no menu.
- A aba continua "Início | Soluna": `CabecalhoPagina` ganhou `tituloDocumento`, para o título da aba ser diferente do título da página.
- "Bem-vindo ao Soluna" virou "Boas-vindas ao Soluna" também na tela de login, para não presumir o gênero.
- Saíram a pasta `inicio/demonstracao/` (cards, gráficos, mapa, tabela e logotipos fictícios), as dependências `apexcharts`, `react-apexcharts` e `jsvectormap`, o CSS delas no `global.css`, os espaçamentos e larguras do Tailwind que só a demonstração usava e a exceção da demonstração no teste de cores em hexadecimal.
- No build, a página inicial virou um arquivo de 3 kB (antes carregava os gráficos e o mapa) e o aviso de pacote acima de 500 kB sumiu.
- Testes (5 novos): saudação por faixa de hora, primeiro nome e data por extenso, saudação com e-mail, permissão e título da aba, atalho de usuários só para administradores e atalho do perfil para MEMBRO. Os testes de rotas e de login deixaram de simular a página inicial e usam a real.
- Conferido no navegador com a API simulada na página, em tela grande e no celular (375 px, sem rolagem lateral).

## F10 — Erros e acabamento

- Páginas 404, 403 e "servidor indisponível" (usando `GET /saude`), tela de carregamento inicial, título da aba por página, responsividade e revisão de acessibilidade (teclado, foco, contraste).

**Commit:** `feat(web): adicionar paginas de erro e revisar acessibilidade`

**Como foi feito:**
- O que o plano pedia e já existia: 404 e 403 (F5), servidor indisponível (F5), tela "Verificando sua sessão..." (F5) e título da aba por página (F3 em diante). A F10 completou o resto.
- **Falhas inesperadas:** `LimiteErro` (componente de classe, em `compartilhados/componentes`) segura erros de renderização. `LimitePagina` envolve a página nos dois layouts (o menu continua; trocar de endereço limpa o erro) e mostra "Algo deu errado" com "Tentar de novo" e "Voltar ao início". `LimiteAplicacao`, no `main.tsx`, é o último recurso e oferece só "Recarregar a página". Antes, qualquer erro deixava a tela em branco.
- **Página que não baixa:** quando o arquivo de uma página carregada sob demanda falha (nova versão publicada ou conexão caiu), aparece "Não foi possível abrir a página" com "Recarregar a página". `ehFalhaAoCarregarPagina` reconhece as mensagens do Chrome, do Firefox e do Safari.
- **Servidor indisponível com `GET /saude`:** a tela pergunta ao backend o que houve e diz se ele não respondeu, se está no ar com o banco fora, ou se respondeu e o problema foi a sessão. Enquanto ele está fora, verifica de novo a cada 10 segundos e restaura a sessão sozinha quando ele volta. Se o servidor já respondia ao abrir a tela, espera o clique, para não entrar em ciclo. `verificarSaude` usa o `fetch` direto, porque o cliente HTTP trata todo 503 sem `codigo` como "sem conexão".
- **Carregamento inicial:** o `index.html` mostra "Soluna." e "Carregando..." até o JavaScript iniciar (antes era uma tela branca), com aviso em `<noscript>` e `theme-color`.
- **Acessibilidade:**
  - Ao trocar de página no painel, o foco vai para a área de conteúdo (`<main>`), e o leitor de tela anuncia a página nova; na primeira página aberta, não.
  - `prefers-reduced-motion`: sem animações nem transições para quem pediu ao sistema.
  - Contraste conferido por teste no tema: textos com 4,5:1 sobre os fundos em que aparecem, selos e alertas com 4,5:1 sobre o próprio tom a 10%, e contorno dos campos com 3:1. Dois problemas apareceram e foram corrigidos: a borda dos campos (`#DCE5E0`, 1,3:1) virou o token `borda-controle` (`#88938E`), e as cores de situação foram escurecidas um pouco (tabela acima).
  - Conferido com o teclado no navegador: "Pular para o conteúdo" é o primeiro item, o menu é alcançável com Tab e abre com Enter, e o foco vai para o conteúdo.
- **Responsividade:** já vinha das tarefas anteriores (gaveta no celular, tabela com rolagem horizontal, página inicial em uma coluna); conferida de novo no celular na F9.
- Testes (13 novos): falha na página com nova tentativa, erro limpo ao trocar de endereço, página que não baixa, falha da aplicação inteira, mensagens dos navegadores, servidor sem resposta, banco fora, sessão restaurada sozinha quando o servidor volta, espera do clique quando o servidor já respondia, foco ao navegar e três de contraste.
- Conferido no navegador com o backend desligado (tela explica que o servidor não respondeu) e, depois, com a API simulada na página: a sessão voltou sozinha em até 10 segundos.

## F11 — Documentação

- Atualizar a seção "Web" do [ARQUITETURA.md](ARQUITETURA.md) e o README do `apps/web`; criar a skill `.claude/skills/pagina/SKILL.md` com o passo a passo para criar uma página no padrão pagina/logica/estilos.

**Commit:** `docs(web): documentar arquitetura do front-end`

**Como foi feito:**
- Skill [`pagina`](../.claude/skills/pagina/SKILL.md): o que perguntar antes (rota, quem acessa, rotas da API, menu e atalhos), as funcionalidades de referência (`perfil/` e `usuarios/`), o papel de cada arquivo (`.api.ts`, `.logica.ts`, `.estilos.ts`, `.pagina.tsx`, `.componente.tsx`), onde registrar rota, menu e atalho, os cuidados de acessibilidade, como testar com o MSW e as checagens finais.
- [ARQUITETURA.md](ARQUITETURA.md): seção "Web" sem as menções ao template provisório, com `formularios/` e `validacao/` na estrutura, o arquivo `.api.ts` no padrão e as funcionalidades de exemplo; o passo "Web" entrou em "Como adicionar uma funcionalidade" e a skill nova na lista de skills.
- README do `apps/web`: como rodar, o que a aplicação tem, a organização das pastas, a vitrine, como criar uma página e como validar.

## Perguntas em aberto

1. ~~**Identidade visual**~~ — paleta definida (ver F2). Falta o **logotipo**; até lá, marca em texto e favicon provisório.
2. ~~**Tema escuro**~~ — suspenso: por enquanto só o tema claro (ver F2).
3. ~~**Página inicial**~~ — resolvido na F9: tela de boas-vindas com a conta e atalhos, sem indicadores (a API ainda não tem dados de negócio).
4. **Escopo de negócio:** além de perfil e usuários, quais módulos o Soluna terá (para prever menu e rotas)?
5. ~~**Estilo (D1)**~~ — confirmado: `.estilos.ts` + `tailwind-variants`.
6. ~~**Bibliotecas (D2/D3)**~~ — confirmado: TanStack Query, `react-hook-form` e objetos de valor do domínio na validação.
7. **Responsividade/público:** a web será usada em celular também, ou o celular fica só com o `apps/mobile`?
8. **Licença do template:** a licença do TailAdmin Pro permite uso neste projeto, e ele deve continuar fora do Git?
9. **Funcionalidades que dependem da API:** recuperar senha ("esqueci a senha"), reativar usuário e editar dados de outro usuário não existem no backend. Entram no escopo agora?
