# Plano de ação — backend (`apps/backend`)

> **Status: concluído em 17/12/2026.** Planejado e executado no mesmo dia; o commit de cada tarefa está na tabela abaixo. O estado atual da API está descrito em [ARQUITETURA.md](ARQUITETURA.md).
>
> | Tarefa | Commit |
> | --- | --- |
> | T1 | `fddd5ef` refactor(backend): separar criacao do app da subida do servidor |
> | T2 | `99696e6` refactor(backend): organizar pastas por contexto |
> | T3 | `6b153d3` refactor(backend): padronizar validacao e injecao nos controllers |
> | T4 | `f9f64ce` refactor(sessoes): mover geracao e hash do token de renovacao para provedor |
> | T5 | `95969a5` fix(backend): mapear erros por classe e padronizar codigos de autenticacao |
> | T6 | `d75a7a2` refactor(backend): centralizar e validar a configuracao |
> | T7 | `6066e55` feat(autenticacao): exigir senha atual e limitar tentativas de login |
> | T8 | `f25d468` feat(backend): adicionar start, verificacao de saude e limpeza de sessoes |
> | T9 | `d475e28` test(backend): checar tipos dos testes e cobrir sessoes no banco |
> | T10 | o commit que fecha este plano: docs(backend): atualizar arquitetura apos reorganizacao |

Objetivo: organizar o backend por contexto, como o domínio, tirar dos controllers as regras de negócio e de infraestrutura, padronizar validação e erros e deixar a API pronta para rodar fora do ambiente de desenvolvimento.

Situação no início do plano: `npm test --workspace=@soluna/backend` passa (42 testes; 3 de integração pulados sem `TESTAR_POSTGRES=1`) e `tsc --noEmit` não aponta erros.

Situação no fim do plano: o backend tem 83 testes mais 11 de integração com o PostgreSQL (`TESTAR_POSTGRES=1`), e o domínio tem 230; `npm run typecheck` checa também os testes, e `npm run build` seguido de `npm run start:backend` sobe a API sem `tsx`.

Cada tarefa é entregue em **um commit** (Conventional Commits), com testes que começam com "Deve" e com `npm test` passando na raiz. Quando uma tarefa muda a interface de um caso de uso ou de um repositório, o domínio (`modulos`) e o backend são ajustados **no mesmo commit**, para que a `main` nunca fique quebrada.

## Decisões (recomendações)

Estas regras ainda não estão definidas no código. As tarefas seguem as recomendações abaixo. Se alguma for recusada, ajuste a tarefa indicada antes de começar.

| # | Decisão | Recomendação | Tarefa |
| --- | --- | --- | --- |
| D1 | O que o Zod valida nos controllers? | Só tipo e formato (string, número, UUID de rota, inteiro da paginação). O conteúdo (e-mail, senha, nome, permissão) fica com o domínio, que devolve os códigos específicos | T3 |
| D2 | O logout com refresh token já rotacionado ou revogado deve responder 401? | Não: o logout é idempotente e responde sempre `204`, limpando o cookie | T5 |
| D3 | Alterar a senha ou o e-mail deve exigir a senha atual? | Sim, nos dois casos. Alterar a senha também revoga as outras sessões do usuário | T7 |
| D4 | O `POST /usuarios` deve retornar o usuário criado? | Sim: `201 { id }` | T8 |
| D5 | Como padronizar os códigos de erro de autenticação? | `TOKEN_INVALIDO` para JWT ausente, malformado ou expirado; `SESSAO_INVALIDA` para sessão revogada ou expirada e para usuário inexistente ou desativado; `CREDENCIAIS_INVALIDAS` só para falha no login | T5 |

## Ordem e dependências

```
T1 Separar app e servidor ─▶ T2 Pastas por contexto ─▶ T3 Controllers ─▶ T4 Renovação ─▶ T5 Erros
                                                                                              │
T6 Configuração  (depois de T2) ──────────────────────────────────────────────────────────────┤
                                                                                              ▼
                                                     T7 Segurança ─▶ T8 Produção ─▶ T9 Testes ─▶ T10 Documentação
```

T2, T3, T4 e T5 mexem nos mesmos controllers, rotas e testes de rota. Por isso **devem ser feitas em sequência**. Só a T6 pode rodar ao mesmo tempo que outra tarefa, desde que a T2 já esteja concluída.

---

## T1 — Separar a criação do app da subida do servidor

**Problemas:**
- [`servidor.ts`](../apps/backend/src/servidor.ts) cria o Fastify, registra os plugins e já chama `listen`. Os testes não conseguem usar o app real e repetem a configuração de JWT e cookie ([`usuario.rota.test.ts`](../apps/backend/test/usuario.rota.test.ts)); uma mudança no servidor não é percebida pelos testes.
- `Fastify()` é criado sem logger, então `request.log.error` no tratador de erros não registra nada, embora a documentação diga que os erros 500 vão para o log.
- Não há encerramento controlado nem tratamento de falha no `listen`.

**O que fazer:**
- Criar `src/app.ts` com `construirApp(opcoes)`, que registra o tratador de erros, os plugins de cookie e JWT e as rotas, e recebe os segredos por parâmetro (os testes passam segredos próprios).
- Ativar o logger do Fastify (nível configurável na T6; por enquanto `info`, desligado nos testes).
- `servidor.ts` passa só a chamar `construirApp`, fazer o `listen` com `.catch` (registra e encerra com código 1) e tratar `SIGINT`/`SIGTERM` com `app.close()` e `prisma.$disconnect()` (hook `onClose`).
- Os testes de rota e de controller passam a usar `construirApp`.

**Testes:**
- Deve registrar no log o erro interno inesperado.
- Deve desconectar o banco ao fechar o app.

**Pronto quando:** nenhum teste monta Fastify, JWT e cookie manualmente.

**Commit:** `refactor(backend): separar criacao do app da subida do servidor`

---

## T2 — Organizar as pastas por contexto

**Problemas:**
- A pasta `autenticacao/` guarda tudo: rotas e controller de usuários, os repositórios Prisma de usuário e de sessão, o cursor e o bcrypt. O domínio é separado por contexto, o backend não.
- `rotasUsuario` registra também as rotas de login, renovação e logout, e é ela que monta as dependências.
- Os padrões variam: controllers com `export default`, adaptadores com exportação nomeada; `bcrypt-hash-senha.ts` sem sufixo de papel; casos de uso importados como `XxxCasoDeUso` em um controller e sem o sufixo no outro.

**O que fazer (somente mover e renomear, sem mudar comportamento):**

| Destino | Conteúdo |
| --- | --- |
| `src/compartilhados/` | `env.ts`, `tratador-erros.ts`, `@types/` |
| `src/autenticacao/` | `autenticacao.rota.ts` (`rotasAutenticacao`: login, renovar, logout), `autenticacao.controller.ts`, `autenticacao.middleware.ts` |
| `src/usuarios/` | `usuario.rota.ts` (`rotasUsuarios`), `usuario.controller.ts`, `usuario.prisma.ts`, `usuario.cursor.ts`, `bcrypt-hash-senha.provedor.ts` |
| `src/sessoes/` | `sessao.prisma.ts` |
| `src/dependencias.ts` | único lugar que instancia repositórios, provedores e casos de uso e os entrega às rotas |

- Padronizar: classes de adaptadores e controllers com exportação nomeada; casos de uso importados sempre com o sufixo `CasoDeUso`.
- `decorateRequest('usuarioAutenticado', null)` vai para um plugin de autenticação registrado uma vez no app (com `fastify-plugin`, para não ficar preso ao escopo de um plugin de rotas).
- Mover os testes para `test/autenticacao/`, `test/usuarios/` e `test/sessoes/`.

**Como foi feito (diferenças em relação ao planejado):**
- `dependencias.ts` define o tipo `Adaptadores` (repositório de usuários, hash de senha, repositório de sessões) e `montarDependencias(adaptadores)`, que cria os controllers e a verificação de JWT. Os adaptadores reais (Prisma e bcrypt) são criados em `servidor.ts` e passados a `construirApp`; assim, importar o app não carrega o cliente do Prisma.
- Os testes recebem adaptadores falsos por `construirAppTeste()`, sem `vi.mock`. Os testes de login, renovação, logout e verificação de JWT saíram de `usuario.rota.test.ts` para `test/autenticacao/autenticacao.rota.test.ts`.
- `decorateRequest` ficou direto em `construirApp`, na raiz do app, sem precisar de `fastify-plugin`.
- As rotas viraram plugins (`rotasAutenticacao`, `rotasUsuarios`) que recebem controllers e verificações como opções.

**Pronto quando:** `npm test` e `npm run build` passam, cada arquivo está na pasta do seu contexto e nenhuma rota instancia dependências.

**Commit:** `refactor(backend): organizar pastas por contexto`

---

## T3 — Padronizar os controllers

**Problemas:**
- Os controllers criam `new CasoDeUso(...)` a cada requisição, enquanto o middleware recebe casos de uso já criados.
- Esquemas Zod ora são constantes do arquivo, ora são escritos dentro dos métodos.
- O login usa `z.email()` (e-mail inválido vira `DADOS_INVALIDOS`), as demais rotas usam `z.string()` e deixam o domínio responder `EMAIL_INVALIDO`. `alterarPermissao` usa `z.enum(PERMISSOES)`, mas `cadastrar` aceita qualquer texto na permissão.
- O login não usa `.strict()`, embora a documentação diga que todos os corpos usam.
- Os controllers leem `request.user.sub` mesmo com `request.usuarioAutenticado` preenchido pelo middleware.

**O que fazer:**
- Controllers recebem os casos de uso prontos no construtor (vindos de `dependencias.ts`).
- Todos os esquemas viram constantes no topo do controller, com `.strict()` em todos os corpos.
- Aplicar D1: login passa a `z.object({ email: z.string(), senha: z.string() }).strict()`; `alterarPermissao` passa a `z.string()` (o domínio responde `PERMISSAO_USUARIO_INVALIDA`).
- Ler o id do usuário logado de `request.usuarioAutenticado` (criar um auxiliar que lança `SESSAO_INVALIDA` se estiver vazio, para não usar `!`).

**Testes:**
- Deve rejeitar campos extras no corpo do login.
- Deve responder com o código do domínio quando o e-mail do login tiver formato inválido.
- Deve responder com o código do domínio quando a nova permissão não existir.

**Como foi feito:**
- Cada controller recebe um objeto com seus casos de uso (`CasosDeUsoAutenticacao`, `CasosDeUsoUsuario`), criados uma vez em `montarDependencias`. `ValidarSessaoCasoDeUso` é a mesma instância no controller e na verificação de JWT.
- O auxiliar é `usuarioLogado(request)`, em `autenticacao.middleware.ts`.
- O antigo teste "Deve rejeitar dados de login inválidos" foi dividido: um teste para campos de tipo errado ou ausentes (`DADOS_INVALIDOS`) e o teste do e-mail com formato inválido (`EMAIL_INVALIDO`).
- `AutenticacaoController` ainda recebe o `UsuarioRepositorio`, usado só na renovação para conferir o usuário. Ele sai na T4, quando a renovação passa a usar `ValidarSessaoUsuarioCasoDeUso`.

**Commit:** `refactor(backend): padronizar validacao e injecao nos controllers`

---

## T4 — Tirar as regras do fluxo de renovação

**Problemas:**
- `renovarToken` testa `usuario.deletadoEm !== null` direto, em vez de usar `ValidarSessaoUsuarioCasoDeUso`, que já existe para isso.
- A verificação de `segundosRestantes` aparece em `renovarToken` e de novo em `emitirTokens`.
- A geração do `jti` e o SHA-256 ficam no controller: são detalhes de infraestrutura.

**O que fazer:**
- Domínio: criar a porta `ProvedorTokenRenovacao` em `sessoes/provedores/` com `gerar(): string` e `hash(token: string): string`.
- Backend: implementar `CryptoTokenRenovacao` em `src/sessoes/` (`randomBytes(32)` em base64url e SHA-256 em hexadecimal).
- `CriarSessao`, `RenovarSessao` e `EncerrarSessao` passam a receber o token puro e gerar o hash pelo provedor; `RenovarSessao` passa a devolver o novo token e a sessão.
- O controller de renovação usa `ValidarSessaoUsuarioCasoDeUso` para o usuário e deixa a verificação de expiração só em `emitirTokens`.

**Testes (domínio):**
- Deve gravar somente o hash do token de renovação ao criar a sessão.
- Deve devolver um novo token diferente do anterior ao renovar a sessão.

**Testes (backend):**
- Deve gerar tokens de renovação diferentes a cada chamada.
- Deve rejeitar a renovação de usuário desativado com `SESSAO_INVALIDA`.

**Como foi feito:**
- `CriarSessao` não recebe mais o hash: gera o token pelo provedor e devolve `{ sessao, tokenRenovacao }`.
- `RenovarSessao` passou a buscar a sessão ativa antes de trocar o hash (antes o controller chamava `ValidarSessao` e depois `RenovarSessao`) e devolve a sessão já com o novo hash. O controller não usa mais `ValidarSessaoCasoDeUso`, que fica só na verificação de JWT.
- `AutenticacaoController` não recebe mais o `UsuarioRepositorio`. `ValidarSessaoUsuarioCasoDeUso` é a mesma instância no controller e na verificação de JWT.
- O `jti` do refresh token passou a ser validado só como texto de 1 a 512 caracteres: o formato é responsabilidade do provedor, e o JWT já vem assinado.
- O teste de usuário desativado cobre também o usuário inexistente (mesma regra) e confere o código `SESSAO_INVALIDA`; o provedor ganhou um segundo teste, de hash determinístico e aceito por `RefreshTokenHash`.
- Os códigos de erro das sessões (`CREDENCIAIS_INVALIDAS`) continuam iguais; a padronização é da T5 (D5).

**Commit:** `refactor(sessoes): mover geracao e hash do token de renovacao para provedor`

---

## T5 — Arrumar o tratamento de erros

**Problemas:**
- O tratador escolhe o status pelo **nome** da classe ([`tratador-erros.ts`](../apps/backend/src/compartilhados/tratador-erros.ts)). Como `ErroAplicacao` faz `name = new.target.name`, uma subclasse nova de `ErroValidacao` cairia em 500, embora a documentação diga que basta estender uma classe mapeada.
- Erros do Prisma não são convertidos: dois cadastros simultâneos com o mesmo e-mail (P2002) e `update` em registro inexistente (P2025) respondem 500. `UsuarioPrisma.salvar` sem senha lança um `Error` genérico.
- Códigos diferentes para a mesma situação (ver D5) e códigos do backend (`TOKEN_INVALIDO`, `DADOS_INVALIDOS`, `REQUISICAO_INVALIDA`, `ERRO_INTERNO`) escritos como texto solto.
- O logout responde 204 para cookie inválido ou expirado, mas 401 para token já rotacionado.

**O que fazer:**
- Mapear o status com `instanceof` sobre as classes do domínio, da mais específica para a mais geral.
- Criar `src/compartilhados/codigos-erro-http.ts` com os códigos próprios do backend.
- Converter `PrismaClientKnownRequestError`: P2002 em `email` → `409 EMAIL_JA_CADASTRADO`; P2025 → `404 USUARIO_NAO_ENCONTRADO`. Trocar o `Error` genérico de `salvar` por um erro de aplicação.
- Aplicar D5 no middleware, nos casos de uso de sessão e no tratador.
- Aplicar D2 no logout.

**Testes:**
- Deve responder com o status da classe base para uma subclasse de erro de domínio.
- Deve responder 409 quando o banco recusar e-mail duplicado.
- Deve responder 404 quando o usuário a atualizar não existir no banco.
- Deve responder `TOKEN_INVALIDO` para access token malformado.
- Deve responder 204 no logout com refresh token já rotacionado.

**Como foi feito:**
- A conversão dos erros do Prisma ficou no `UsuarioPrisma` (o significado de `P2002` e `P2025` depende do modelo), com auxiliares genéricos em `src/compartilhados/erros-prisma.ts`. Com o adaptador `pg`, o Prisma 7 não preenche `meta.target` no `P2002`; o nome da restrição (`usuarios_email_key`) vem em `meta.driverAdapterError.cause.constraint.index`. Isso foi conferido contra o PostgreSQL e está coberto por testes de integração.
- O `Error` genérico de `UsuarioPrisma.salvar` sem senha foi mantido: só acontece por erro de programação, então responder 500 (e registrar no log) é o correto.
- **Bug encontrado nos testes:** com `instanceof`, quase todos os testes de rota passaram a receber 500. O Vitest carregava pelo Vite os arquivos do domínio importados diretamente, e o domínio compilado carregava os próprios arquivos com `require`, gerando duas cópias de cada classe. O servidor real (Node/tsx) não tem o problema, e a comparação pelo nome escondia isso. Correção: `server.deps.external` para `modulos/dist` em `vitest.config.mts`.
- `TOKEN_INVALIDO` também é usado para refresh token com conteúdo inesperado e para access token com `sub`/`sid` que não são UUID.
- No logout com token já renovado, a sessão não é revogada (o token antigo não a identifica mais): quem tem o token atual continua conectado. O teste deixa isso explícito.
- Testes a mais que os planejados: repasse dos demais erros do banco sem conversão, dois testes de integração (e-mail duplicado e atualização de usuário inexistente no PostgreSQL) e conferência dos códigos `SESSAO_INVALIDA` e `TOKEN_INVALIDO` nos testes de logout, rotação e refresh token inválido.

**Commit:** `fix(backend): mapear erros por classe e padronizar codigos de autenticacao`

---

## T6 — Arrumar a configuração

**Problemas:**
- [`env.ts`](../apps/backend/src/compartilhados/env.ts) exige `BD_USUARIO`, `BD_SENHA` e `BD_BANCO_DE_DADOS`, que só o Docker usa.
- `NODE_ENV` é lido direto de `process.env` no controller, sem validação.
- A validade do access token (15 min) e o custo do bcrypt (10) estão fixos no código.
- O `.env` é carregado em três lugares: `env.ts`, `apps/bd/prisma/client.ts` e `apps/bd/prisma.config.ts`.

**O que fazer:**
- `env.ts` valida só o que o backend usa: `DATABASE_URL`, `PORTA`, segredos JWT, `NODE_ENV` (`development` | `test` | `production`, padrão `development`), `NIVEL_LOG`, `ACESSO_TOKEN_SEGUNDOS` (padrão 900) e `BCRYPT_CUSTO` (padrão 10, entre 10 e 14).
- `BcryptHashSenha` e `emitirTokens` recebem esses valores por construtor ou por `construirApp`.
- `@soluna/bd` exporta uma fábrica `criarPrisma(url)` em vez de ler o `.env`; o backend passa `env.DATABASE_URL`. O `prisma.config.ts` continua lendo o `.env` (só é usado pela CLI do Prisma).
- Atualizar `.env.example` e a tabela de variáveis da documentação.

**Testes:**
- Deve aceitar o ambiente sem as variáveis do banco usadas só pelo Docker.
- Deve recusar custo de bcrypt fora do intervalo permitido.
- Deve marcar o cookie como `secure` em produção.

**Como foi feito:**
- O esquema e a validação ficaram em `src/compartilhados/configuracao.ts` (`validarConfiguracao`), testáveis sem ler o `.env`. `env.ts` só carrega o `.env` (com `quiet: true`, sem a mensagem do dotenv no log) e exporta `env`.
- Variáveis vazias (`PORTA=`) contam como ausentes e recebem o padrão. `DATABASE_URL` precisa começar com `postgres://` ou `postgresql://`; `ACESSO_TOKEN_SEGUNDOS` vai de 60 a 3600. A mensagem de erro aponta a variável inválida (`z.prettifyError`).
- `UsuarioPrisma` e `SessaoPrisma` recebem o cliente pelo construtor, então o teste de conversão de erros não precisa mais de `vi.mock`. O teste de integração cria o cliente com `criarPrisma(env.DATABASE_URL)`.
- `construirApp` ganhou `acessoTokenSegundos` (padrão 900) e `cookieSeguro` (padrão `false`), repassados ao `AutenticacaoController` por `montarDependencias`.
- Testes a mais que os planejados: padrões para variáveis vazias, conversão de números, limites da validade do token, `NODE_ENV` desconhecido, URL que não é do PostgreSQL, segredos curtos ou iguais, variáveis obrigatórias, validade configurada do access token, custo do bcrypt aplicado e senhas com hash de outro custo.

**Commit:** `refactor(backend): centralizar e validar a configuracao`

---

## T7 — Segurança da autenticação

**Problemas:**
- O login não tem limite de tentativas (força bruta).
- O login responde mais rápido quando o e-mail não existe, porque pula o bcrypt: dá para descobrir e-mails cadastrados pelo tempo de resposta.
- Alterar a senha ou o e-mail não pede a senha atual nem revoga as outras sessões: um access token roubado basta para tomar a conta.

**O que fazer:**
- Registrar `@fastify/rate-limit` só nas rotas de `/autenticacao` (por exemplo, 5 tentativas de login por minuto por IP e e-mail).
- Domínio — `AutenticacaoUsuario`: quando o usuário não existir ou estiver desativado, comparar a senha com um hash fixo antes de lançar o erro.
- Domínio — aplicar D3: `AlterarSenha` e `AlterarEmail` recebem `senhaAtual` e lançam `CREDENCIAIS_INVALIDAS` se ela não conferir; `AlterarSenha` recebe `SessaoRepositorio` e revoga as sessões do usuário, exceto a atual (nova operação `revogarOutrasDoUsuario(usuarioId, sessaoAtualId, agora)`).
- Backend: ajustar os corpos de `PATCH /usuarios/perfil/senha` e `/email` para `{ senhaAtual, ... }`.

**Testes (domínio):**
- Deve comparar a senha mesmo quando o e-mail não estiver cadastrado.
- Deve rejeitar a alteração de senha com a senha atual incorreta.
- Deve rejeitar a alteração de e-mail com a senha atual incorreta.
- Deve revogar as outras sessões ao alterar a senha e manter a sessão atual.

**Testes (backend):**
- Deve responder 429 após exceder o limite de tentativas de login.

**Como foi feito:**
- **Senha atual errada responde `403 SENHA_ATUAL_INCORRETA`, e não `CREDENCIAIS_INVALIDAS`:** isso cumpre a D5, que reserva `CREDENCIAIS_INVALIDAS` para o login. E um 401 faria o cliente achar que a sessão acabou, embora ela continue válida.
- O hash fictício do login é gerado pelo próprio `ProvedorHashSenha` na primeira vez e reaproveitado, então tem o mesmo custo dos hashes reais (`BCRYPT_CUSTO`). Se a geração falhar, a próxima tentativa gera de novo. No servidor real, o login com e-mail inexistente e com e-mail cadastrado levou o mesmo tempo (cerca de 82 ms); só o primeiro login após a inicialização é mais lento.
- `AlterarSenha` recebe `sessaoAtualId` nos dados; o controller usa o `sid` do access token. As outras sessões só são revogadas depois que a nova senha é gravada.
- O formato da nova senha e do novo e-mail é validado antes de conferir a senha atual: um dado inválido responde 400 sem gastar uma comparação de bcrypt.
- Dois limites no login: 5 por minuto por IP e e-mail (o e-mail é normalizado: maiúsculas e espaços não driblam o limite) e 20 por minuto por IP. O hook `rateLimit` do plugin só roda uma vez por requisição, então o segundo limite era ignorado (os testes pegaram isso); a solução foi `createRateLimit` num `preHandler` próprio.
- O 429 ganhou o código `MUITAS_TENTATIVAS` no tratador de erros, em vez do genérico `REQUISICAO_INVALIDA`.
- `npm install` adicionou `@fastify/rate-limit` e a dependência `ip-address`.
- Testes a mais que os planejados: hash fictício para usuário sem senha e desativado, geração única do hash fictício e nova tentativa após falha, nenhuma revogação quando a gravação falha, usuário sem senha cadastrada ao alterar a senha, rotas exigindo `senhaAtual` (400), rotas com senha atual errada (403, sessão continua válida), revogação das outras sessões pela API e limite por IP com e-mails diferentes.

**Commit:** `feat(autenticacao): exigir senha atual e limitar tentativas de login`

---

## T8 — Preparar para produção

**Problemas:**
- Não existe script `start`; o backend só roda com `tsx`. O `@soluna/bd` exporta arquivos `.ts`, e não foi verificado se o `dist` roda com `node`.
- Não há rota de verificação de saúde.
- Sessões expiradas ou revogadas nunca são apagadas.
- `POST /usuarios` responde 201 sem corpo (D4).

**O que fazer:**
- `@soluna/bd`: adicionar `build` (compila `prisma/client.ts` e o cliente gerado para `dist/`) e apontar `exports` para o JavaScript compilado; ajustar `turbo.json` (`@soluna/bd#build` depende de `@soluna/bd#generate`).
- Backend: adicionar `"start": "node dist/servidor.js"` e o comando `npm run start:backend` na raiz.
- Criar `GET /saude`, que responde `200 { status: "ok" }` e confere a conexão com o banco (`SELECT 1`); `503` se o banco não responder.
- Domínio: `SessaoRepositorio.removerEncerradas(antesDe: Date)`; backend: executar a limpeza ao subir o servidor e a cada 24 h (sessões expiradas ou revogadas há mais de 7 dias).
- Aplicar D4: `AdicionarUsuario` retorna o `Usuario` criado e a rota responde `201 { id }`.

**Testes:**
- Deve responder 200 na verificação de saúde quando o banco estiver disponível.
- Deve responder 503 na verificação de saúde quando o banco não responder.
- Deve retornar o id do usuário cadastrado.
- Deve remover somente sessões encerradas antes da data informada.

**Pronto quando:** `npm run build` seguido de `npm run start:backend` sobe a API sem `tsx`.

**Como foi feito:**
- `@soluna/bd` compila `prisma/` (cliente gerado e `client.ts`) com `tsconfig.build.json`; o `exports` aponta para `dist`. Antes, `node dist/servidor.js` falhava ao carregar `apps/bd/prisma/client.ts`. O Vitest também passou a externalizar `apps/bd/dist`, pelo mesmo motivo de `modulos/dist` (`instanceof` com o erro do Prisma).
- **Além do plano:** cada pacote ganhou `prebuild`, que apaga o próprio `dist` antes de compilar (sem dependência nova, com `node -e`). Também entrou `PROXIES_CONFIAVEIS` (0 a 5, padrão 0), que configura o `trustProxy` do Fastify para o limite de login da T7 ver o IP real. Os tipos do Fastify não aceitam número, então o valor vira uma função que confia nos N saltos mais próximos.
- `GET /saude` recebe `verificarBanco` por `construirApp` (o servidor passa `SELECT 1`) e espera no máximo 2 s; banco fora do ar ou lento responde `503 { status: "indisponivel" }` e registra um aviso no log.
- A regra de retenção (7 dias) ficou no domínio, no caso de uso `LimparSessoesEncerradas`. O agendamento (`agendarLimpezaSessoes`) roda ao subir e a cada 24 h, com o temporizador em `unref`; uma falha só vai para o log, e o servidor continua.
- `AdicionarUsuario` devolve o usuário sem a senha.
- Conferido com `npm run build` e `npm run start:backend` (sem `tsx`): com o banco disponível, `/saude` respondeu 200 e a limpeza rodou; com uma `DATABASE_URL` inacessível, o servidor continuou de pé, `/saude` respondeu 503 e a falha da limpeza foi para o log.
- Testes a mais que os planejados: 503 por tempo esgotado, agendamento da limpeza (repetição, cancelamento e falha), `PROXIES_CONFIAVEIS` (validação e efeito no limite de login) e um teste de integração de sessões no PostgreSQL que também cobre `revogarOutrasDoUsuario`, da T7.

**Commit:** `feat(backend): adicionar start, verificacao de saude e limpeza de sessoes`

---

## T9 — Completar os testes

**Problemas:**
- O `tsconfig` do backend só inclui `src`: os testes não passam pela checagem de tipos.
- Não há teste de integração para `SessaoPrisma` (rotação atômica, revogação).
- Faltam cenários de rota: alterar e-mail e senha pelo perfil, e-mail duplicado na alteração, desativar usuário inexistente (404), desativar usuário já desativado (idempotente).

**O que fazer:**
- Criar `tsconfig.test.json` (inclui `src` e `test`, `noEmit`) e um script `typecheck` executado pelo Turborepo.
- Criar `test/sessoes/sessao.prisma.integracao.test.ts` (roda com `TESTAR_POSTGRES=1`).
- Adicionar os cenários de rota que faltam.

**Testes:**
- Deve rotacionar o hash somente quando o hash atual conferir.
- Deve aceitar somente uma de duas rotações simultâneas com o mesmo hash.
- Deve revogar todas as sessões ativas do usuário.
- Deve alterar o próprio e-mail pela rota de perfil.
- Deve rejeitar a alteração para um e-mail já cadastrado por outro usuário.
- Deve responder 404 ao desativar um usuário inexistente.
- Deve responder 204 ao desativar um usuário já desativado.

**Como foi feito:**
- `tsconfig.test.json` e o script `typecheck` entraram também no `modulos`, além do backend; `npm run typecheck` na raiz roda os dois pelo Turborepo. Os testes do domínio não tinham erro de tipo.
- Erros de tipo encontrados nos testes do backend: os namespaces `app.jwt.access` e `app.jwt.refresh` não tinham tipo (corrigido em `@types/fastify-jwt.d.ts`), e os imports dinâmicos de `@/...` dos testes de integração precisavam de `.js`, porque no modo `nodenext` o `import()` usa a resolução de ESM.
- O teste de integração de sessões começou na T8 (limpeza e `revogarOutrasDoUsuario`); aqui ganhou rotação (hash errado, outro usuário, sessão revogada ou expirada, hash já trocado), rotação simultânea (repetida 5 vezes, estável), revogação e `revogarTodasDoUsuario`.
- O teste de alteração de e-mail confere também a normalização (`Novo@Example.com` vira `novo@example.com`); o de usuário já desativado confere que as sessões não são revogadas de novo.

**Commit:** `test(backend): checar tipos dos testes e cobrir sessoes no banco`

---

## T10 — Atualizar a documentação

**O que fazer:**
- `docs/ARQUITETURA.md`: nova estrutura de pastas, `construirApp`, tabela de variáveis, endpoints (`/saude`, corpos com `senhaAtual`, resposta do cadastro), códigos de erro e limite de tentativas.
- `README.md`: comandos `build` e `start:backend`.
- Preencher a tabela de commits no topo deste arquivo e marcar o plano como concluído.

**Como foi feito:**
- A documentação foi atualizada a cada tarefa (T1 a T9); aqui ficou a revisão do `ARQUITETURA.md` inteiro contra o código.
- Corrigido: na T8, a pasta `saude/` tinha entrado na árvore do domínio em vez da árvore do backend.
- Completado: `404` em `PATCH /usuarios/:id/permissao` e `DELETE /usuarios/:id`, `204` ao desativar usuário já desativado, `USUARIO_DESATIVADO` na tabela de erros, o `preHandler` do limite no fluxo da requisição e a pasta `saude/` nos testes.
- `README.md`: `npm run typecheck` e os testes de integração.

**Commit:** `docs(backend): atualizar arquitetura apos reorganizacao`
