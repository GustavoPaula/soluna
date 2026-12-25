# Arquitetura do Soluna

Este documento descreve como o repositório está organizado, como as camadas se comunicam e quais convenções o código segue. Para instruções rápidas de execução, veja o [README](../README.md).

## Visão geral

O Soluna é um monorepo npm (workspaces) orquestrado pelo [Turborepo](https://turbo.build). Hoje ele implementa **autenticação com sessões** e **gestão de usuários**, expostas por uma API HTTP e consumidas por uma aplicação web.

```
soluna/
├── modulos/          @soluna/modulos  – domínio: entidades, objetos de valor, casos de uso (sem dependência de framework)
├── apps/
│   ├── backend/      @soluna/backend  – API HTTP (Fastify), adaptadores Prisma e bcrypt
│   ├── bd/           @soluna/bd       – schema Prisma, migrações e cliente do PostgreSQL
│   ├── web/          @soluna/web      – SPA React + Vite + Tailwind (identidade do Soluna sobre o TailAdmin)
│   └── mobile/       reservado (sem código)
├── .claude/skills/   skills do Claude Code para gerar entidades, objetos de valor, casos de uso e páginas da web
├── docker-compose.yml PostgreSQL 16 para desenvolvimento
├── tsconfig.json     configuração TypeScript compartilhada (strict)
└── turbo.json        pipeline de tarefas
```

Dependências entre pacotes:

```
@soluna/web ──HTTP (/api)──▶ @soluna/backend ──▶ @soluna/modulos
                                   │
                                   └──────────▶ @soluna/bd ──▶ PostgreSQL
```

O domínio (`modulos`) não conhece o backend, o Prisma nem o Fastify. O backend implementa as interfaces de repositório definidas no domínio (inversão de dependência).

## Stack

| Camada | Tecnologias |
| --- | --- |
| Linguagem | TypeScript 7 (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) |
| Domínio | TypeScript puro, `uuid` |
| API | Fastify 5, `@fastify/jwt`, `@fastify/cookie`, `@fastify/rate-limit`, Zod 4, bcryptjs, dotenv |
| Persistência | Prisma 7 com `@prisma/adapter-pg`, PostgreSQL 16 |
| Web | React 19, React Router 7, Vite 8, Tailwind 3, `tailwind-variants`, testes com Testing Library, jsdom e MSW |
| Testes | Vitest (cobertura V8 em `modulos`) |
| Execução | dev: `tsx watch` (backend), Vite (web); produção: `node dist/servidor.js` (`npm run start:backend`) |

## Configuração e execução

1. Copie `.env.example` para `.env` na raiz e preencha:

    | Variável | Obrigatória | Uso |
    | --- | --- | --- |
    | `BD_USUARIO`, `BD_SENHA`, `BD_BANCO_DE_DADOS` | só para o Docker | credenciais do container PostgreSQL; o backend não as usa |
    | `DATABASE_URL` | sim | URL do PostgreSQL (`postgresql://...`), usada pelo backend e pela CLI do Prisma |
    | `JWT_ACESSO_SEGREDO`, `JWT_RENOVACAO_SEGREDO` | sim | segredos dos tokens; mínimo de 32 caracteres e **devem ser diferentes** |
    | `NODE_ENV` | não | `development` (padrão), `test` ou `production`; em `production` o cookie de renovação é `secure` |
    | `PORTA` | não | porta do backend (padrão `3333`); também usada pelo proxy do Vite |
    | `PROXIES_CONFIAVEIS` | não | quantos proxies reversos ficam na frente da API, de 0 (padrão) a 5; define o IP usado no limite de login (`X-Forwarded-For`) |
    | `NIVEL_LOG` | não | nível do log do Fastify: `fatal`, `error`, `warn`, `info` (padrão), `debug`, `trace` ou `silent` |
    | `ACESSO_TOKEN_SEGUNDOS` | não | validade do access token, de 60 a 3600 (padrão `900`) |
    | `BCRYPT_CUSTO` | não | custo do bcrypt, de 10 a 14 (padrão `10`); hashes antigos continuam válidos |

    Variáveis vazias usam o padrão. O backend valida tudo com Zod em [`configuracao.ts`](../apps/backend/src/compartilhados/configuracao.ts) e encerra com uma mensagem que aponta a variável inválida. Só [`env.ts`](../apps/backend/src/compartilhados/env.ts) lê o `.env` da raiz; o restante do backend recebe os valores já validados. O pacote `@soluna/bd` não lê o `.env`: quem lê é só a CLI do Prisma, em `prisma.config.ts`.

2. Comandos principais (na raiz):

    | Comando | O que faz |
    | --- | --- |
    | `npm install` | instala todos os workspaces |
    | `npm run dev:db` | sobe o PostgreSQL com Docker Compose (dados em `apps/bd/postgres`) |
    | `npm run prisma:generate` | gera o cliente Prisma em `apps/bd/prisma/generated` |
    | `npm run prisma:migrate:up` | aplica as migrações (`prisma migrate deploy`) |
    | `npm run dev` | compila dependências e inicia backend + web |
    | `npm run dev:backend` / `npm run dev:web` | inicia só um dos apps |
    | `npm run build` | compila todos os pacotes (cada um apaga o próprio `dist` antes, para não sobrar arquivo de versão antiga) |
    | `npm run start:backend` | inicia o backend compilado com `node`, sem `tsx` (rode o build antes) |
    | `npm test` | executa os testes via Turborepo |
    | `npm run typecheck` | checa os tipos do domínio, do backend e da web, incluindo os testes (`tsconfig.test.json`) |

3. A migração inicial cria o usuário **ADMIN** (`admin@admin.com`), o único com essa permissão. Use-o para o primeiro login e cadastre os demais usuários pela API — não existe cadastro público.

### Pipeline do Turborepo

- `build`, `test` e `dev` dependem do `build` dos pacotes dos quais dependem (`^build`). Por isso `@soluna/modulos` é compilado para `modulos/dist` antes de o backend rodar: **o backend consome o domínio compilado**, não o código-fonte. Após alterar `modulos`, rode o build (ou `npm run dev`, que faz isso).
- `@soluna/bd#build` depende de `@soluna/bd#generate`: o cliente Prisma gerado é compilado junto com `prisma/client.ts` para `apps/bd/dist`, e o pacote exporta só o JavaScript compilado.
- `@soluna/backend#build` e `#dev` também dependem de `@soluna/bd#generate`.
- `typecheck` depende do `build` dos pacotes dos quais o pacote depende; no backend, também de `@soluna/bd#generate`.
- Nenhuma tarefa usa cache (`cache: false`).

## Domínio — `modulos`

Organizado por contexto, cada um com `modelo/` (entidades e objetos de valor do contexto), `provedores/` (interfaces de portas) e `casos-de-uso/`. O que é usado por mais de um contexto fica em `compartilhados/`.

```
modulos/src/
├── compartilhados/
│   ├── entidade.ts            classe base Entidade
│   ├── objeto-valor.ts        classe base ObjetoValor
│   ├── caso-de-uso.ts         interface CasoDeUso<Entrada, Saida>
│   ├── id.ov.ts, email.ov.ts  objetos de valor usados por mais de um contexto
│   └── erros/                 hierarquia de erros e códigos
├── usuarios/
│   ├── modelo/                Usuario e objetos de valor (Senha, SenhaHash, NomeCompleto, PermissaoUsuario)
│   ├── provedores/            UsuarioRepositorio, ProvedorHashSenha, tipos de listagem
│   └── casos-de-uso/
└── sessoes/
    ├── modelo/                Sessao e objetos de valor (RefreshTokenHash, datas da sessão)
    ├── provedores/            SessaoRepositorio e ProvedorTokenRenovacao
    └── casos-de-uso/
```

O pacote é exportado como `@soluna/modulos/<caminho>` (ex.: `@soluna/modulos/usuarios/modelo/usuario.entidade`), apontando para `dist/`. Internamente usa o alias `@/` → `src/`, resolvido no build por `tsc-alias`.

### Blocos de construção

**Objeto de valor** ([`objeto-valor.ts`](../modulos/src/compartilhados/objeto-valor.ts)) — imutável, comparado por valor (`igual`, `diferente`, `paraString`). Padrão de implementação: construtor privado, `static criar(...)` que normaliza o valor quando necessário, chama `private static validar(...)` e lança `ErroValidacao` com um código de [`constantes-erros.ts`](../modulos/src/compartilhados/erros/constantes-erros.ts).

| Objeto de valor | Contexto | Regras |
| --- | --- | --- |
| `Id` | compartilhado | UUID válido; gera v4 se omitido; normaliza para minúsculas |
| `Email` | compartilhado | remove espaços das pontas e converte para minúsculas; não vazio, ≤ 120 caracteres, formato RFC simplificado, parte local ≤ 64 |
| `NomeCompleto` | usuários | remove espaços das pontas; só letras e espaços, sem espaços duplos, com sobrenome, 10–100 caracteres |
| `Senha` | usuários | 6–50 caracteres, sem espaços, ≤ 72 bytes (limite do bcrypt) |
| `SenhaHash` | usuários | formato de hash bcrypt |
| `PermissaoUsuario` | usuários | `ADMIN`, `SUPERVISOR` ou `MEMBRO` (tipo `Permissao`); `ehSupervisor()` (verdadeiro para `ADMIN` e `SUPERVISOR`), `ehAdmin()`, `ehAtribuivel()` (só `SUPERVISOR` e `MEMBRO`) |
| `DataDesativacao` | usuários | data válida ou `null` (usuário ativo) |
| `RefreshTokenHash` | sessões | SHA-256 em hexadecimal (64 caracteres) |
| `DataCriacaoSessao`, `DataExpiracaoSessao`, `DataRevogacaoSessao` | sessões | datas válidas; expiração posterior à criação; revogação opcional |

**Entidade** ([`entidade.ts`](../modulos/src/compartilhados/entidade.ts)) — identidade por `Id`, propriedades congeladas, igualdade por id e `clonar(novasPropriedades)`, que passa pelo construtor e portanto **revalida** tudo. As entidades concretas usam construtor privado + `static criar`, validam cada atributo com o respectivo objeto de valor e expõem métodos de comportamento que retornam uma **nova instância**.

- `Usuario`: `nomeCompleto`, `email`, `senha` (hash, opcional e privada), `permissao`, `deletadoEm`.
    - Consultas: `ehSupervisor()` (inclui o ADMIN), `ehAdmin()`, `estaAtivo()`.
    - Alterações: `alterarNomeCompleto`, `alterarEmail`, `alterarSenha(hash)`, `alterarPermissao`, `desativar(agora)` (não altera um usuário já desativado). `alterarPermissao` e `desativar` lançam `ADMIN_PROTEGIDO` para o ADMIN.
    - `semSenha()` devolve um clone sem o hash; `paraJSON()` expõe apenas `id`, `nomeCompleto`, `email` e `permissao`.
- `Sessao`: `usuarioId`, `refreshTokenHash`, `criadaEm`, `expiraEm`, `revogadaEm`.
    - `Sessao.iniciar({ usuarioId, refreshTokenHash, agora })` cria uma sessão que expira em `DURACAO_SESSAO_EM_SEGUNDOS` (7 dias).
    - `estaAtiva(agora)`, `foiRevogada()` e `segundosRestantes(agora)`.

**Caso de uso** — classe exportada por padrão, sufixo `CasoDeUso`, dependências (interfaces) injetadas no construtor. Todo caso de uso exporta `type DadosEntrada`, implementa `CasoDeUso<DadosEntrada, Saida>` e recebe os dados em um único objeto: `executar(dados, idUsuarioLogado?)`. Quem faz a operação chega por `idUsuarioLogado`.

**Provedores** (`<contexto>/provedores/`) — interfaces que o backend implementa:

- `UsuarioRepositorio`: `salvar`, `atualizar(usuario)` (preserva o hash quando o usuário vem sem senha), `buscarPorEmail`, `buscarPorId`, `listar`.
- `SessaoRepositorio`: `criar`, `buscarAtiva`, `rotacionar`, `revogar`, `revogarTodasDoUsuario`, `revogarOutrasDoUsuario` (todas menos a sessão atual), `removerEncerradas` (apaga as expiradas ou revogadas antes de uma data e devolve quantas).
- `ProvedorHashSenha`: `gerar(senha)` e `comparar(senha, hash)`.
- `ProvedorTokenRenovacao`: `gerar()` cria o token de renovação entregue ao cliente e `hash(token)` devolve o SHA-256 em hexadecimal gravado na sessão.

**Erros** — todos estendem `ErroAplicacao(codigo, mensagem)`. A classe determina o status HTTP no backend (por `instanceof`, então uma subclasse herda o status da classe base):

| Classe | HTTP | Exemplo |
| --- | --- | --- |
| `ErroValidacao` | 400 | e-mail em formato inválido |
| `ErroNaoAutenticado` | 401 | `CREDENCIAIS_INVALIDAS` (só no login), `SESSAO_INVALIDA` (sessão revogada, expirada ou já renovada; usuário logado inexistente ou desativado), `USUARIO_DESATIVADO` (operação no próprio perfil por usuário desativado; na API, `verificarJwt` responde antes com `SESSAO_INVALIDA`) |
| `ErroNaoAutorizado` | 403 | `ACESSO_NEGADO` (solicitante não é supervisor ativo), `SENHA_ATUAL_INCORRETA` (senha atual errada ao alterar senha ou e-mail; 403, e não 401, porque a sessão continua válida) |
| `ErroNaoEncontrado` | 404 | usuário inexistente |
| `ErroDuplicidade` | 409 | e-mail já cadastrado |
| `ErroRegraNegocio` | 422 | alterar um usuário desativado, rebaixar ou desativar o ADMIN (`ADMIN_PROTEGIDO`), atribuir a permissão ADMIN (`PERMISSAO_NAO_ATRIBUIVEL`), alterar a própria permissão ou desativar a própria conta (`OPERACAO_NA_PROPRIA_CONTA`) |

### Regras de negócio

- **Autorização no domínio**: cadastrar, listar, alterar permissão e desativar usuários exigem um supervisor ativo (`exigirSupervisor`). O middleware do backend continua como primeira barreira.
- **Usuário ativo**: as operações sobre o próprio perfil exigem que o usuário logado exista e esteja ativo (`buscarUsuarioAtivo`). Usuários desativados não fazem login.
- **Usuário ADMIN**: existe um único usuário `ADMIN`, criado por migração. Ele tem todas as permissões de supervisor, só ele altera os próprios dados (pelas rotas de perfil) e não pode ser rebaixado nem desativado (`ADMIN_PROTEGIDO`). A permissão `ADMIN` não pode ser atribuída pela aplicação (`PERMISSAO_NAO_ATRIBUIVEL`). Como o ADMIN sempre existe e está ativo, o sistema nunca fica sem administrador, sem precisar contar administradores nem usar transação.
- **Própria conta**: quem faz a operação não pode alterar a própria permissão nem desativar a própria conta pelas rotas de gestão de usuários (`OPERACAO_NA_PROPRIA_CONTA`), para que um supervisor não se rebaixe ou se desative por engano. A verificação vem logo depois de `exigirSupervisor`, antes de buscar o usuário alvo, e vale também para o ADMIN.
- **Desativação**: grava `deletadoEm` (*soft delete*), é idempotente e revoga todas as sessões ativas do usuário.
- **E-mail único**: a unicidade considera o e-mail normalizado (minúsculas, sem espaços nas pontas).

As verificações compartilhadas ficam em [`verificacoes-usuario.ts`](../modulos/src/usuarios/casos-de-uso/verificacoes-usuario.ts).

### Casos de uso

| Contexto | Caso de uso | Resumo |
| --- | --- | --- |
| usuários | `AdicionarUsuario` | supervisor; recusa a permissão ADMIN, valida senha, rejeita e-mail duplicado, gera hash e salva |
| usuários | `AutenticacaoUsuario` | confere e-mail/senha; usuários desativados não entram. Sem usuário, sem senha ou desativado, compara a senha com um hash fictício (gerado pelo provedor na primeira vez), para o tempo de resposta não revelar quais e-mails existem |
| usuários | `BuscarPerfilUsuario` | retorna o usuário ativo sem senha |
| usuários | `AlterarNomeCompleto`, `AlterarEmail`, `AlterarSenha` | alteram dados do próprio usuário ativo (e-mail continua único). `AlterarEmail` e `AlterarSenha` exigem `senhaAtual`; `AlterarSenha` também recebe `sessaoAtualId` e revoga as outras sessões do usuário |
| usuários | `AlterarPermissaoUsuario` | supervisor; recusa usuários desativados, o ADMIN como alvo e a atribuição de ADMIN |
| usuários | `DesativarUsuario` | supervisor; desativa e revoga sessões; recusa o ADMIN; idempotente |
| usuários | `ListarUsuarios` | supervisor; lista ativos com paginação por cursor |
| usuários | `ValidarSessaoUsuario` | garante que o usuário do token existe e está ativo |
| sessões | `CriarSessao` | gera o token de renovação, grava a sessão só com o hash dele e devolve `{ sessao, tokenRenovacao }` |
| sessões | `ValidarSessao` | devolve a sessão ativa (não revogada nem expirada) |
| sessões | `RenovarSessao` | recebe o token atual, confere a sessão ativa, troca o hash pelo de um novo token e devolve `{ sessao, tokenRenovacao }`; um token já trocado é recusado |
| sessões | `EncerrarSessao` | revoga a sessão pelo hash do token; devolve se revogou |
| sessões | `LimparSessoesEncerradas` | apaga as sessões expiradas ou revogadas há mais de 7 dias (`RETENCAO_SESSAO_ENCERRADA_EM_DIAS`); devolve quantas apagou |

## Persistência — `apps/bd`

- Schema em [`schema.prisma`](../apps/bd/prisma/schema.prisma); o cliente é gerado em CommonJS em `prisma/generated` (não versionado).
- Tabelas em snake_case mapeadas para campos camelCase:
    - `usuarios` — `email` único (o domínio grava sempre normalizado), enum `PermissaoUsuario`, `deletado_em` para desativação lógica.
      A migração `20261206000000_criar_tabela_usuarios` cria um índice único parcial (no máximo um `ADMIN`) e um `CHECK` que impede o `ADMIN` de ficar desativado. Nela o nível ainda se chama `SUPER`; a migração `20261225000000_renomear_permissoes` renomeou `SUPER` para `ADMIN` e o antigo `ADMIN` para `SUPERVISOR`. O schema do Prisma não representa esses dois itens; preserve-os se gerar migrações com `prisma migrate dev`.
    - `sessoes` — FK para `usuarios` (`ON DELETE RESTRICT`), índices em `usuario_id` e `expira_em`.
- Migrações SQL em `prisma/migrations/` com prefixo de data (`AAAAMMDDhhmmss_descricao`).
- O pacote é compilado para `dist/` (`tsconfig.build.json`) e exporta `@soluna/bd/prisma/client` com `criarPrisma(urlConexao)`, que cria o `PrismaClient` com o adaptador `pg`, e o tipo `ClientePrisma`. O backend cria um cliente em `servidor.ts` com `DATABASE_URL` validada e o passa aos repositórios pelo construtor.

## API — `apps/backend`

Estrutura (arquitetura hexagonal simplificada):

```
src/
├── app.ts                        construirApp(): cria o Fastify com logger, plugins, tratador de erros e rotas, sem abrir a porta
├── servidor.ts                   cria os adaptadores (Prisma, bcrypt), chama construirApp, abre a porta, agenda a limpeza de sessões e encerra com app.close() (desconecta o Prisma) em SIGINT/SIGTERM
├── dependencias.ts               tipo Adaptadores e montarDependencias(): liga os adaptadores aos controllers e à verificação de JWT
├── compartilhados/
│   ├── env.ts                    lê o .env da raiz e exporta a configuração validada
│   ├── configuracao.ts           esquema e validação das variáveis de ambiente (validarConfiguracao)
│   ├── tratador-erros.ts         converte erros em respostas { codigo, mensagem }
│   ├── codigos-erro-http.ts      códigos que só existem na camada HTTP (DADOS_INVALIDOS, TOKEN_INVALIDO, ...)
│   ├── erros-prisma.ts           identifica erros conhecidos do Prisma e a restrição única violada
│   └── @types/fastify-jwt.d.ts   tipos do payload JWT e decorators
├── autenticacao/
│   ├── autenticacao.rota.ts      rotasAutenticacao: login, renovação, logout
│   ├── autenticacao.controller.ts login, renovação, logout
│   └── autenticacao.middleware.ts verificarJwt e verificarSupervisor
├── usuarios/
│   ├── usuario.rota.ts           rotasUsuarios: cadastro, listagem, perfil, permissão, desativação
│   ├── usuario.controller.ts     endpoints de usuários; valida a forma da entrada com Zod
│   ├── usuario.prisma.ts         UsuarioRepositorio → Prisma
│   ├── usuario.cursor.ts         codificação/validação do cursor em base64url
│   └── bcrypt-hash-senha.provedor.ts ProvedorHashSenha → bcryptjs (custo em BCRYPT_CUSTO)
├── saude/
│   └── saude.rota.ts             rotasSaude: GET /saude, que confere o banco com limite de 2 s
└── sessoes/
    ├── sessao.prisma.ts          SessaoRepositorio → Prisma
    ├── limpeza-sessoes.ts        agendarLimpezaSessoes: limpa as sessões encerradas ao subir e a cada 24 h; falhas só vão para o log
    └── crypto-token-renovacao.provedor.ts ProvedorTokenRenovacao → node:crypto (32 bytes em base64url, SHA-256)
```

As pastas seguem os contextos do domínio. Controllers e adaptadores usam exportação nomeada, e os casos de uso são importados com o sufixo `CasoDeUso`. As rotas recebem controllers e verificações prontos como opções do plugin; nenhuma rota instancia dependências.

Fluxo de uma requisição: **rota → hooks `onRequest` (JWT, permissão) → controller (forma da entrada com Zod) → caso de uso → repositório (Prisma)**. Erros sobem até `tratarErros`. O login é público e passa antes por um `preHandler` que aplica o limite de tentativas.

Os controllers recebem os casos de uso prontos no construtor (criados uma vez em `montarDependencias`) e leem quem faz a operação de `request.usuarioAutenticado`, preenchido por `verificarJwt`, pelo auxiliar `usuarioLogado(request)`.

O logger do Fastify (pino, em JSON) fica ligado no servidor e desligado nos testes. Os testes criam o app com `construirAppTeste()` (`test/construir-app-teste.ts`), que usa a mesma configuração do servidor com segredos próprios e adaptadores falsos, sem `vi.mock`.

### Endpoints

| Método | Rota | Acesso | Resposta |
| --- | --- | --- | --- |
| GET | `/saude` | público | `200 { status: "ok" }`; `503 { status: "indisponivel" }` se o banco não responder em 2 s |
| POST | `/autenticacao/login` | público | `200 { accessToken }` + cookie `refreshToken`; `429 MUITAS_TENTATIVAS` acima do limite |
| POST | `/autenticacao/renovar` | cookie de renovação | `200 { accessToken }` + novo cookie |
| POST | `/autenticacao/logout` | cookie de renovação | `204`, remove o cookie; idempotente (também sem cookie ou com token inválido, já renovado ou já revogado) |
| POST | `/usuarios` | SUPERVISOR ou ADMIN | `201 { id }`; `422` para permissão ADMIN |
| GET | `/usuarios?limite=&cursor=` | SUPERVISOR ou ADMIN | `{ usuarios, proximoCursor, temProximaPagina }` |
| GET | `/usuarios/perfil` | autenticado | dados do usuário |
| PATCH | `/usuarios/perfil/nome` | autenticado | `204` (`{ novoNomeCompleto }`) |
| PATCH | `/usuarios/perfil/email` | autenticado | `204` (`{ senhaAtual, novoEmail }`); `403 SENHA_ATUAL_INCORRETA` |
| PATCH | `/usuarios/perfil/senha` | autenticado | `204` (`{ senhaAtual, novaSenha }`), revoga as outras sessões; `403 SENHA_ATUAL_INCORRETA` |
| PATCH | `/usuarios/:id/permissao` | SUPERVISOR ou ADMIN | `204` (`{ novaPermissao }`); `404` para usuário inexistente; `422` para usuário desativado, alvo ADMIN ou `novaPermissao` ADMIN |
| DELETE | `/usuarios/:id` | SUPERVISOR ou ADMIN | `204` (desativação lógica e revogação das sessões; também para usuário já desativado); `404` para usuário inexistente; `422` para o ADMIN |

Os corpos são validados com `z.object(...).strict()`, em esquemas declarados no topo de cada controller. O Zod confere só a forma da entrada (campos presentes, tipos, UUID nos parâmetros de rota, inteiro na paginação): campo ausente, de tipo errado ou extra gera `400 DADOS_INVALIDOS`. O conteúdo (e-mail, senha, nome, permissão) é validado pelo domínio, que responde com o código específico, por exemplo `400 EMAIL_INVALIDO` ou `400 PERMISSAO_USUARIO_INVALIDA`. A listagem aceita `limite` de 1 a 100 (padrão 20).

### Autenticação e sessões

- **Access token** (namespace `access`): JWT com `sub` (usuário), `sid` (sessão) e `permissao`; validade de `ACESSO_TOKEN_SEGUNDOS` (padrão 15 minutos), nunca além do fim da sessão; enviado em `Authorization: Bearer`.
- **Refresh token** (namespace `refresh`): JWT com `sub`, `sid` e `jti` aleatório; enviado **apenas** no cookie `refreshToken` (`httpOnly`, `sameSite=strict`, `secure` quando `NODE_ENV=production`). A sessão dura 7 dias a partir do login (`Sessao.iniciar` no domínio).
- O `jti` é o token de renovação gerado pelo domínio (`ProvedorTokenRenovacao`). No banco fica apenas o **SHA-256 do `jti`**. Cada renovação gera um novo `jti` e troca o hash de forma atômica (`updateMany` condicionado ao hash atual): um refresh token reutilizado é rejeitado.
- Na renovação, o controller só lê o JWT do cookie, confere o usuário com `ValidarSessaoUsuario` (`401 SESSAO_INVALIDA` se não existir ou estiver desativado) e chama `RenovarSessao`. A verificação de tempo restante de sessão fica só em `emitirTokens`.
- `verificarJwt` valida o access token, a sessão (`sid` ativa e não revogada) e o usuário (existe e não está desativado) em toda requisição protegida, preenchendo `request.usuarioAutenticado`. Logout e desativação têm efeito imediato, e a desativação também revoga as sessões no banco.
- **Limite de tentativas de login** (`@fastify/rate-limit`, registrado com `global: false`): 5 por minuto por IP e e-mail e 20 por minuto por IP, com qualquer e-mail. Acima disso, `429 MUITAS_TENTATIVAS` com o cabeçalho `retry-after`. Os contadores ficam na memória do processo. Os valores estão em [`autenticacao.rota.ts`](../apps/backend/src/autenticacao/autenticacao.rota.ts), que usa `createRateLimit` porque o plugin só deixa um hook `rateLimit` rodar por requisição.
- Alterar a senha revoga as outras sessões do usuário; a sessão que fez a alteração continua ativa.
- `verificarSupervisor()` lança `403 ACESSO_NEGADO` se o usuário não for `SUPERVISOR` nem `ADMIN`. É a primeira barreira: os casos de uso repetem a verificação no domínio.

### Formato de erro

Toda falha responde `{ "codigo": string, "mensagem": string }`. Além dos códigos de domínio, o backend usa os códigos de [`codigos-erro-http.ts`](../apps/backend/src/compartilhados/codigos-erro-http.ts): `DADOS_INVALIDOS` (Zod), `TOKEN_INVALIDO` (JWT ausente, malformado, expirado ou com `sub`/`sid` que não são UUID), `MUITAS_TENTATIVAS` (429, limite de tentativas), `REQUISICAO_INVALIDA` (outros 4xx) e `ERRO_INTERNO` (500, registrado em log).

Na autenticação, cada código tem um caso só: `TOKEN_INVALIDO` para problema no JWT, `SESSAO_INVALIDA` para sessão ou usuário que não valem mais e `CREDENCIAIS_INVALIDAS` para e-mail ou senha errados no login.

O repositório Prisma converte as recusas do banco em erros do domínio: e-mail repetido (`P2002` na restrição `usuarios_email_key`, por exemplo em dois cadastros simultâneos) vira `409 EMAIL_JA_CADASTRADO`, e atualização de usuário inexistente (`P2025`) vira `404 USUARIO_NAO_ENCONTRADO`. Com o adaptador `pg`, o nome da restrição vem em `meta.driverAdapterError.cause.constraint.index`, e não em `meta.target`.

## Web — `apps/web`

SPA React com a identidade visual do Soluna sobre o layout do TailAdmin. Cobre tudo o que a API oferece hoje: login, sessão, perfil, gestão de usuários e página inicial. O [plano do front-end](PLANO-FRONTEND.md) registra as decisões e como cada parte foi feita (F1 a F11); para criar uma página nova, siga a skill [`pagina`](../.claude/skills/pagina/SKILL.md).

Estrutura atual de `src/` (alias `@/`):

| Pasta | Conteúdo |
| --- | --- |
| `app/` | `main.tsx` (entrada), `rotas.tsx` (tabela de rotas, páginas sob demanda), `provedores.tsx` (consultas, notificações e sessão) e `cliente-consultas.ts` (QueryClient) |
| `funcionalidades/<contexto>/` | código de cada funcionalidade; hoje `autenticacao/` (API, sessão, guardas de rota e login), `perfil/`, `usuarios/`, `inicio/` (boas-vindas e atalhos), `erros/` (404, 403, servidor indisponível, falha inesperada) e `vitrine/` |
| `compartilhados/` | código usado por mais de uma funcionalidade: `api/` (cliente HTTP, `ErroApi`, mensagens de erro), `componentes/` (UI base, exportada por `index.ts`), `layouts/` (`painel/` e `autenticacao/`), `formularios/` (erros da API nos campos), `validacao/` (regras do domínio) e `estilos/variantes.ts` (o `tv` do projeto) |
| `estilos/` | `tema.css` (cores da marca em variáveis CSS, só tema claro por enquanto: único lugar com valores de cor) e `global.css` (Tailwind, fonte e movimento reduzido) |
| `recursos/` | fontes (os ícones são SVG em `compartilhados/componentes/icone`) |

- **Padrão de arquivos:** cada componente ou página separa marcação (`.componente.tsx` / `.pagina.tsx`), estilo (`.estilos.ts`, com o `tv` de `@/compartilhados/estilos/variantes`), lógica quando tem comportamento (`.logica.ts`, hooks sem JSX) e chamadas à API (`.api.ts`, só com `requisitar`). Exemplos completos: `compartilhados/componentes/modal/` (componente), `funcionalidades/perfil/` (formulários) e `funcionalidades/usuarios/` (listagem, modais e confirmação).
- **Vitrine:** em desenvolvimento, `/vitrine` mostra todos os componentes base; não entra no build.
- **Cores:** o `tailwind.config.cjs` só tem tokens semânticos (`primaria`, `secundaria`, `destaque`, `suave`, `realce`, `fundo`, `superficie`, `borda`, `borda-controle`, `texto`, `texto-suave`, `sobre-*`, `sucesso`, `alerta`, `perigo`, `informacao`), ligados às variáveis de `tema.css`; a paleta e o uso de cada token estão na F2 do [plano do front-end](PLANO-FRONTEND.md). O Kiwi (`destaque`) não é usado como cor de texto. Testes impedem cor em hexadecimal fora de `tema.css` e conferem o contraste (4,5:1 para textos, 3:1 para o contorno dos campos).
- **Tema:** só o claro, por enquanto. O tema escuro foi suspenso; os valores e como reativar estão na F2 do plano do front-end.
- [`cliente-http.ts`](../apps/web/src/compartilhados/api/cliente-http.ts): toda chamada à API passa por `requisitar()`, em `/api/...` com `credentials: 'same-origin'`. O **token de acesso fica só em memória** e vai em `Authorization: Bearer`; quando a API responde `401 TOKEN_INVALIDO`, o cliente renova com o cookie e repete a requisição uma vez. A renovação é deduplicada e serializada entre abas com `navigator.locks` (o servidor troca o cookie a cada renovação). Se a sessão não vale mais, `aoEncerrarSessao` avisa a sessão, que volta ao login.
- Erros: `ErroApi` (`status`, `codigo`, `tentarEmSegundos`) e `mensagemDeErro()` em [`mensagens-erro.ts`](../apps/web/src/compartilhados/api/mensagens-erro.ts), o único lugar que transforma erro em texto de tela. Nos formulários, `aplicarErroApi` ([`erros-formulario.ts`](../apps/web/src/compartilhados/formularios/erros-formulario.ts)) põe o erro no campo a que ele se refere.
- Validação dos formulários: react-hook-form com as regras do domínio. [`regras-dominio.ts`](../apps/web/src/compartilhados/validacao/regras-dominio.ts) é o único arquivo da web que importa `@soluna/modulos` (o pacote compilado, em CommonJS); cada arquivo do domínio importado precisa estar em `optimizeDeps.include` no `vite.config.ts`, e o domínio importado não pode usar APIs só do Node (por isso `Senha` usa `TextEncoder`). A API continua sendo quem valida de verdade.
- Sessão: [`sessao.logica.ts`](../apps/web/src/funcionalidades/autenticacao/sessao.logica.ts) expõe `useSessao()` com `estado` (`verificando`, `autenticada`, `encerrada`, `indisponivel`), `usuario` (perfil de `GET /usuarios/perfil`, consulta `['sessao', 'perfil']` do TanStack Query), `ehSupervisor`, `entrar`, `sair` e `tentarNovamente`.
- Rotas ([`rotas.tsx`](../apps/web/src/app/rotas.tsx)): `/login` (`RotaPublica` + `LayoutAutenticacao`); `/`, `/perfil` e `/usuarios` (`RotaProtegida` + `LayoutPainel`; `/usuarios` também em `RotaSupervisor`); qualquer outro endereço mostra 404 no painel. Em `/usuarios`, SUPERVISOR e ADMIN listam (paginação por cursor), cadastram, trocam a permissão e desativam usuários; o ADMIN e a própria conta não têm ações na tela. Cada página é um `default export` carregado com `lazy`. Sem sessão, a `RotaProtegida` leva ao login guardando a página pedida no estado da navegação, e a `RotaPublica` volta a ela depois de entrar (`destinoAposLogin`, só caminhos internos); quem sai pelo menu não tem página guardada. Se a sessão cair durante o uso, o login avisa que ela expirou.
- Erros: `LimitePagina` (nos layouts) e `LimiteAplicacao` (no `main.tsx`) seguram erros de renderização e falhas ao baixar uma página, com [`erros.componente.tsx`](../apps/web/src/funcionalidades/erros/erros.componente.tsx). A tela de servidor indisponível consulta `GET /saude` a cada 10 segundos e restaura a sessão quando o servidor volta.
- Acessibilidade: "Pular para o conteúdo" no painel, foco no `<main>` a cada troca de página, `prefers-reduced-motion` respeitado e títulos de aba por página (`useTituloDocumento`).
- Menu do painel: [`itens-navegacao.ts`](../apps/web/src/compartilhados/layouts/painel/itens-navegacao.ts); item com `somenteSupervisor` aparece só para SUPERVISOR e ADMIN, e a rota correspondente fica dentro de `RotaSupervisor`. Esconder no front não protege nada: a API é quem recusa.
- Página inicial ([`inicio.logica.ts`](../apps/web/src/funcionalidades/inicio/inicio.logica.ts)): saudação, conta e atalhos. A lista `atalhos` segue a mesma regra do menu (`somenteSupervisor`); um módulo novo entra nos dois.
- Em desenvolvimento, o Vite faz proxy de `/api` para `http://127.0.0.1:${PORTA}`, removendo o prefixo. Em produção, o servidor web precisa fazer o mesmo e servir `index.html` nas rotas da SPA.

## Testes

| Pacote | Onde | Observações |
| --- | --- | --- |
| `modulos` | `modulos/test/modulos/**` | unitários de objetos de valor, entidades e casos de uso, com repositórios falsos (`vi.fn`); `vitest run --coverage` |
| `backend` | `apps/backend/test/**` | rotas testadas com `app.inject` sobre o app real (`construirAppTeste`, que injeta repositório de usuários e hash de senha falsos e `SessaoMemoria`), com os testes separados em `autenticacao/`, `usuarios/`, `sessoes/`, `saude/` e `compartilhados/`; testes de integração com PostgreSQL (repositórios de usuários e de sessões, incluindo a rotação concorrente do refresh token) só rodam com `TESTAR_POSTGRES=1`. O `vitest.config.mts` externaliza `modulos/dist` e `apps/bd/dist` (`server.deps.external`): sem isso, o Vite carregaria uma segunda cópia das classes do domínio e do Prisma, e `instanceof` falharia nos testes. Os testes de integração usam usuários e datas próprios (sessões no ano 2000) e apagam o que criam |
| `web` | `apps/web/test/**` (espelha `src/`) | Vitest com `jsdom`; telas testadas com Testing Library e a API simulada pelo MSW (`test/suporte/servidor-api.ts`, que falha em requisição sem resposta registrada); `test/configuracao.ts` liga os matchers do `jest-dom`, o MSW e a limpeza entre testes (inclusive do token de acesso). `test/suporte/provedores-teste.tsx` renderiza com roteador e provedores (consultas sem repetição) e `respostas-api.ts` reúne respostas simuladas da API. O `vitest.config.ts` reaproveita o `vite.config.ts` (alias e plugins) |

Regras do [`AGENTS.md`](../AGENTS.md): a descrição de todo teste começa com **"Deve"**, e cada teste verifica uma única regra.

`npm test` na raiz roda os testes dos três pacotes. Para rodar só um: `npm test --workspace=@soluna/backend` (ou `@soluna/modulos`, `@soluna/web`).

O `tsconfig.json` de cada pacote compila só `src`; o `tsconfig.test.json` estende ele, inclui `test` e não gera arquivos, para os testes também passarem pela checagem de tipos (`npm run typecheck`). Nos testes do backend, imports dinâmicos de `@/...` levam `.js` (por exemplo, `await import('@/compartilhados/env.js')`): no modo `nodenext`, `import()` usa a resolução de ESM, que exige a extensão.

## Convenções

- **Idioma**: código, nomes, mensagens e commits em português.
- **Arquivos**: kebab-case com sufixo por papel — `.entidade.ts`, `.ov.ts` (objeto de valor), `.caso.de.uso.ts`, `.repositorio.ts`, `.provedor.ts`, `.controller.ts`, `.rota.ts`, `.prisma.ts`, `.middleware.ts`.
- **Imports**: alias `@/` para o `src` do próprio pacote; `@soluna/<pacote>/...` entre pacotes.
- **Commits**: Conventional Commits, ex.: `feat(usuarios): listar usuarios com paginacao por cursor`.
- **Skills do Claude Code** (`.claude/skills/`): `entidade`, `objeto-valor`, `caso-de-uso` e `pagina` descrevem o passo a passo para criar cada tipo de artefato. Novas skills do projeto ficam em `.claude/skills/<nome>/SKILL.md`. O `CLAUDE.md` importa o `AGENTS.md`, então as regras do projeto valem também para o Claude Code.
- **Coleção Bruno**: a pasta `bruno/` fica só na máquina de cada pessoa e é ignorada pelo Git (`.gitignore`), porque costuma guardar tokens e senhas de teste.

## Como adicionar uma funcionalidade

1. **Domínio**: crie ou reutilize objetos de valor em `modulos/src/<contexto>/modelo` (ou em `compartilhados`, se mais de um contexto os usar), a entidade em `modulos/src/<contexto>/modelo`, a interface de repositório em `provedores/` e o caso de uso em `casos-de-uso/` (com `DadosEntrada`; regras de comportamento ficam na entidade), com testes em `modulos/test/modulos/<contexto>`.
2. **Banco**: altere `schema.prisma`, crie a migração em `apps/bd/prisma/migrations` e rode `npm run prisma:generate`.
3. **API**: na pasta do contexto, implemente o repositório Prisma (e o crie em `servidor.ts`, incluindo-o em `Adaptadores`), um controller que valide a entrada com Zod e chame o caso de uso, e um plugin de rotas com os hooks `onRequest` adequados; ligue o controller em `montarDependencias` e registre o plugin em `construirApp`. Novos erros de domínio devem estender uma classe já mapeada em `tratador-erros.ts` (a subclasse herda o status).
4. **Web**: crie a página em `apps/web/src/funcionalidades/<contexto>/` seguindo a skill [`pagina`](../.claude/skills/pagina/SKILL.md): `.api.ts`, `.logica.ts`, `.estilos.ts` e `.pagina.tsx`, rota em `rotas.tsx`, item de menu e atalho quando couber, e testes com o MSW.
5. **Teste manual**: se usar o Bruno, adicione a requisição à sua coleção local.

## Pontos de atenção

- Troque a senha do usuário ADMIN criado pela migração inicial em qualquer ambiente que não seja local.
- O limite de login usa `request.ip`. Atrás de um proxy reverso, defina `PROXIES_CONFIAVEIS` com o número de proxies, ou todos os acessos parecerão vir do IP do proxy. Não defina sem proxy: qualquer cliente poderia escolher o próprio IP pelo `X-Forwarded-For` e driblar o limite. Com mais de uma instância do backend, os contadores em memória não são compartilhados.
- A limpeza de sessões roda em cada instância do backend; com várias instâncias, ela só se repete (é idempotente).
- Ainda não existe transferência da permissão ADMIN. Se for preciso trocar o ADMIN, a mudança é feita direto no banco, respeitando o índice único (rebaixe o atual antes de promover o novo, na mesma transação).
