# Plano de ação — domínio (`modulos`)

> **Permissões renomeadas em 25/12/2026:** neste documento, `SUPER` corresponde ao atual `ADMIN`, e `ADMIN` (administrador) ao atual `SUPERVISOR`.

> **Status: concluído em 16/12/2026.** O estado atual do domínio está descrito em [ARQUITETURA.md](ARQUITETURA.md). Este arquivo fica como registro das decisões.
>
> | Tarefa | Commit |
> | --- | --- |
> | T1 | `2b11ab9` refactor(modulos): mover objetos de valor para seus contextos |
> | T2 | `b191a1e` fix(usuarios): normalizar e-mail para evitar duplicidade |
> | T3 | `19eb5ec` fix(usuarios): remover espacos nas pontas do nome completo |
> | T4 | `4f1abdc` refactor(erros): adicionar erro de regra de negocio e revisar codigos |
> | T5 | `8ca2c78` refactor(usuarios): mover regras para a entidade e simplificar repositorio |
> | T6 | `6b3d021` feat(usuarios): validar autorizacao e usuario ativo no dominio |
> | T7 | `1a1e354` feat(usuarios): proteger ultimo administrador e revogar sessoes ao desativar |
> | T8 | `cf64ef2` refactor(sessoes): padronizar casos de uso e definir duracao no dominio |
> | T9 | `0c22866` refactor(usuarios): renomear provedor de hash de senha |
> | T10 | limpeza e documentação |
>
> Diferenças em relação ao plano: a migração de normalização de e-mails da T2 foi removida depois, porque o projeto está em desenvolvimento e o banco não tem registros. a conversão de `BuscarPerfilUsuario`, `ValidarSessaoUsuario` e `ListarUsuarios` para `DadosEntrada` foi feita na T6, junto com as demais mudanças nesses casos de uso. Em vez de manter só os getters `$...` em uso, todos foram removidos, porque `ehAdmin()` passou a usar `PermissaoUsuario` diretamente.

Objetivo: corrigir os bugs e as inconsistências encontrados na revisão do domínio e deixar as regras de negócio dentro de `modulos`, testadas e independentes do backend HTTP.

Cada tarefa abaixo é entregue em **um commit** (Conventional Commits), com testes que começam com "Deve" e com `npm test` passando na raiz. Quando uma tarefa muda a interface de um caso de uso ou de um repositório, o backend (`apps/backend`) é ajustado **no mesmo commit**, para que a `main` nunca fique quebrada.

## Padrão de casos de uso

Todo caso de uso segue o padrão do módulo de usuários: exporta `type DadosEntrada`, implementa `CasoDeUso<DadosEntrada, Saida>` e recebe os dados em um único objeto em `executar(dados, idUsuarioLogado?)`. O identificador de quem faz a operação chega pelo segundo parâmetro, `idUsuarioLogado`, definido na interface `CasoDeUso`.

## Decisões (aprovadas)

Estas regras de negócio ainda não existiam no código. As recomendações abaixo foram aprovadas.

| # | Decisão | Recomendação |
| --- | --- | --- |
| D1 | O e-mail deve ser salvo em minúsculas? | Sim: `trim()` + `toLowerCase()` no e-mail inteiro |
| D2 | Nome com espaço nas pontas: remover ou rejeitar? | Remover (`trim()`) e validar o valor resultante |
| D3 | Onde fica a autorização (quem pode fazer o quê)? | No domínio; o middleware continua como primeira barreira |
| D4 | Status HTTP de "operação inválida no estado atual" (ex.: alterar a permissão de um usuário desativado) | Nova classe `ErroRegraNegocio` → **422** |
| D5 | O que conta como "deixar o sistema sem administrador"? | Bloquear rebaixar ou desativar o **último administrador ativo**, inclusive a si mesmo |
| D6 | Desativar um usuário revoga as sessões dele? | Sim, todas as sessões ativas |
| D7 | Métodos sem uso (`Email.parteLocal`, `Email.dominio`, getters `$...`) | Remover os que continuarem sem uso no fim da Tarefa 5 |

## Ordem e dependências

```
T1 Reorganizar objetos de valor ─┐
                                 ├─▶ T2 E-mail ─▶ T3 Nome
                                 ├─▶ T4 Erros ──────────────┐
                                 └─▶ T5 Entidade Usuario ───┼─▶ T6 Autorização ─▶ T7 Último admin
                                                            │
T8 Sessões (padrão + regra de duração) ◀────────────────────┘
T9 Provedor de hash de senha   (independente, depois de T1)
T10 Limpeza e documentação     (por último)
```

Quase todas as tarefas mexem em `usuario.entidade.ts`, nos casos de uso de `usuarios` e em `usuario.prisma.ts`. Por isso, **elas devem ser feitas em sequência**, não em paralelo. As únicas que podem rodar ao mesmo tempo que outras são T8 e T9, desde que a T1 já esteja concluída.

---

## T1 — Mover cada objeto de valor para o seu contexto

**Problema:** `compartilhados/` guarda objetos de valor que só um contexto usa.

**O que fazer (somente mover, sem mudar comportamento):**

| Destino | Arquivos |
| --- | --- |
| `compartilhados/` (permanece) | `entidade.ts`, `objeto-valor.ts`, `caso-de-uso.ts`, `id.ov.ts`, `email.ov.ts`, `erros/` |
| `usuarios/modelo/` | `senha.ov.ts`, `senha-hash.ov.ts`, `nome-completo.ov.ts`, `permissao-usuario.ov.ts` |
| `sessoes/modelo/` | `refresh-token-hash.ov.ts`, `data-criacao-sessao.ov.ts`, `data-expiracao-sessao.ov.ts`, `data-revogacao-sessao.ov.ts` |

- Mover também os testes para `modulos/test/modulos/usuarios/` e `modulos/test/modulos/sessoes/`.
- Atualizar os imports em `modulos` e no backend.
- Atualizar a skill `objeto-valor` (o destino passa a depender do contexto) e `docs/ARQUITETURA.md`.

**Pronto quando:** `npm test` e `npm run build` passam e `compartilhados/` contém só itens usados por mais de um contexto.

**Commit:** `refactor(modulos): mover objetos de valor para seus contextos`

---

## T2 — Normalizar o e-mail (bug)

**Problema:** `Maria@x.com` e `maria@x.com` são tratados como e-mails diferentes. Isso permite cadastro duplicado e faz o login falhar com outra capitalização.

**O que fazer:**
- `Email.criar`: aplicar `trim().toLowerCase()` antes de validar e guardar o valor normalizado.
- `AutenticacaoUsuario` e `AdicionarUsuario`: passar `Email.criar(dados.email).valor` para `buscarPorEmail`, em vez do texto recebido.
- Migração em `apps/bd/prisma/migrations`:
    1. verificar se existem e-mails que colidem ao ignorar maiúsculas (`GROUP BY lower(trim(email)) HAVING count(*) > 1`). Se existirem, a migração falha com uma mensagem clara, para que os duplicados sejam resolvidos manualmente;
    2. `UPDATE usuarios SET email = lower(trim(email))`.

**Testes:**
- Deve converter o e-mail para minúsculas e remover espaços das pontas.
- Deve considerar iguais e-mails que diferem apenas em maiúsculas.
- Deve autenticar o usuário quando o e-mail é informado com outra capitalização.
- Deve rejeitar o cadastro de e-mail já existente com outra capitalização.

**Commit:** `fix(usuarios): normalizar e-mail para evitar duplicidade`

---

## T3 — Remover espaços nas pontas do nome completo

**Problema:** `NomeCompleto` mede o tamanho sem fazer `trim`, e `" Maria Silva"` é salvo com o espaço inicial.

**O que fazer:** em `NomeCompleto.criar`, aplicar `trim()` e validar o valor resultante (o mínimo de 10 caracteres passa a contar sem os espaços das pontas).

**Testes:**
- Deve remover os espaços do início e do fim do nome.
- Deve considerar o tamanho mínimo sem os espaços das pontas.

**Commit:** `fix(usuarios): remover espaços nas pontas do nome completo`

---

## T4 — Revisar a hierarquia e os códigos de erro

**Problemas:** o erro de usuário desativado usa 403; `ValidarSessaoUsuario` usa `CREDENCIAIS_INVALIDAS` para usuário inexistente; existem códigos sem uso.

**O que fazer:**
- Criar `ErroRegraNegocio` (estende `ErroAplicacao`) e mapeá-la para **422** em `apps/backend/src/compartilhados/tratador-erros.ts`.
- `AlterarPermissaoUsuario`: usuário alvo desativado passa a lançar `ErroRegraNegocio(USUARIO_DESATIVADO)`.
- `ValidarSessaoUsuario`: usar um código próprio, `SESSAO_INVALIDA`, mantendo o status 401.
- Remover `SENHA_FRACA` e `DESCONHECIDO`.
- Adicionar o código `ULTIMO_ADMINISTRADOR`, que será usado na T7.

**Testes:**
- Deve responder 422 para `ErroRegraNegocio` (backend, `tratador-erros.test.ts`).
- Deve lançar erro de regra de negócio ao alterar a permissão de um usuário desativado.

**Commit:** `refactor(erros): adicionar erro de regra de negocio e revisar codigos`

---

## T5 — Dar comportamento à entidade `Usuario` e simplificar o repositório

**Problema:** a entidade só valida dados; as regras ficam nos casos de uso, que fazem `clonar` + `alterarPropriedades(Partial<...>)`. A permissão é uma `string` qualquer, e `deletadoEm` não tem validação.

**O que fazer:**
- `PermissaoUsuario`: exportar `type Permissao = 'ADMIN' | 'MEMBRO'`; `Usuario.permissao` passa a ter esse tipo.
- Novo objeto de valor `DataDesativacao` (data válida ou `null`) para `deletadoEm`.
- Métodos na entidade, cada um retornando uma nova instância validada:
    - `ehAdmin()`, `estaAtivo()`
    - `alterarNomeCompleto(nome)`, `alterarEmail(email)`, `alterarSenha(senhaHash)`, `alterarPermissao(permissao)`
    - `desativar(agora)`; se o usuário já estiver desativado, retorna a mesma instância (mantém o comportamento idempotente atual).
- `UsuarioRepositorio`: substituir `alterarPropriedades` e `desativarUsuario` por `atualizar(usuario: Usuario)`. Ajustar `UsuarioPrisma`, preservando o hash da senha quando a entidade vier sem senha.
- Reescrever os casos de uso para usar os métodos da entidade e `atualizar`.
- Substituir as comparações com `'ADMIN'` por `ehAdmin()`.

**Testes:**
- Deve retornar uma nova instância ao alterar cada atributo, sem modificar a original.
- Deve rejeitar valores inválidos em cada método de alteração.
- Deve marcar a data de desativação ao desativar.
- Deve informar se o usuário é administrador e se está ativo.
- Casos de uso: ajustar os testes atuais para verificar `atualizar` com a entidade esperada.

**Commit:** `refactor(usuarios): mover regras para a entidade e simplificar repositorio`

---

## T6 — Autorização e usuário ativo dentro do domínio

**Problema:** só `DesativarUsuario` verifica se quem pede é administrador. `AlterarNome`, `AlterarEmail`, `AlterarSenha` e `BuscarPerfil` não verificam se o usuário está ativo. O domínio depende do middleware para essas regras.

**O que fazer:**
- `AdicionarUsuario`, `AlterarPermissaoUsuario`, `ListarUsuarios` e `DesativarUsuario` recebem o solicitante em `idUsuarioLogado` (o `idSolicitante` sai de `DadosEntrada` em `DesativarUsuario`) e lançam `ErroNaoAutorizado(ACESSO_NEGADO)` se o solicitante não for um administrador ativo.
- `AlterarNome`, `AlterarEmail`, `AlterarSenha` e `BuscarPerfil` lançam `ErroNaoAutenticado` se o usuário logado estiver desativado.
- Extrair essas verificações para funções compartilhadas no contexto `usuarios`, por exemplo `buscarUsuarioAtivo(repositorio, id)` e `exigirAdministrador(repositorio, id)`, para não repetir o código.
- Backend: passar `request.user.sub` a esses casos de uso. O middleware `verificarPermissaoUsuario` continua existindo.

**Testes (para cada caso de uso afetado):**
- Deve rejeitar quando o solicitante não é administrador.
- Deve rejeitar quando o solicitante está desativado.
- Deve rejeitar quando o usuário logado está desativado (alterações do próprio perfil).

**Commit:** `feat(usuarios): validar autorizacao e usuario ativo no dominio`

---

## T7 — Proteger o último administrador e revogar sessões ao desativar

**Problemas:** é possível rebaixar ou desativar o último administrador ativo, e a desativação não revoga as sessões do usuário (hoje só o middleware impede o acesso).

**O que fazer:**
- `UsuarioRepositorio`: adicionar `contarAdministradoresAtivos(): Promise<number>`; implementar no `UsuarioPrisma`.
- `AlterarPermissaoUsuario`: ao trocar `ADMIN` por `MEMBRO`, lançar `ErroRegraNegocio(ULTIMO_ADMINISTRADOR)` se o alvo for o único administrador ativo.
- `DesativarUsuario`: mesma regra quando o alvo é administrador.
- `SessaoRepositorio`: adicionar `revogarTodasDoUsuario(usuarioId, agora)`; `DesativarUsuario` passa a recebê-lo e revoga as sessões após desativar.
- Registrar na T7 que a verificação e a atualização não são atômicas. Se houver dois administradores se rebaixando ao mesmo tempo, os dois podem passar. Isso é aceitável agora; se for preciso garantir, a contagem e a atualização devem rodar numa transação no Prisma.

**Testes:**
- Deve impedir o rebaixamento do último administrador ativo.
- Deve permitir rebaixar um administrador quando existe outro ativo.
- Deve impedir a desativação do último administrador ativo, inclusive por ele mesmo.
- Deve revogar as sessões do usuário desativado.

**Commit:** `feat(usuarios): proteger ultimo administrador e revogar sessoes ao desativar`

---

## T8 — Padronizar os casos de uso de sessão e levar a duração para o domínio

**Problemas:** os casos de uso de sessão não implementam `CasoDeUso` e recebem parâmetros soltos; a duração de 7 dias e o cálculo de `expiraEm` estão no `autenticacao.controller.ts`.

**O que fazer:**
- `CriarSessao`, `ValidarSessao`, `RenovarSessao` e `EncerrarSessao` exportam `type DadosEntrada`, implementam `CasoDeUso<DadosEntrada, Saida>` e recebem um objeto, por exemplo `{ id, usuarioId, hashAtual, novoHash, agora? }`.
- `BuscarPerfilUsuario`, `ValidarSessaoUsuario` e `ListarUsuarios`, que hoje recebem `string` ou outro tipo, também passam a exportar `DadosEntrada`.
- `Sessao.iniciar({ usuarioId, refreshTokenHash, agora })` calcula `expiraEm` com a constante `DURACAO_SESSAO_EM_SEGUNDOS` (7 dias), exportada pelo domínio. `CriarSessao` passa a usá-lo.
- `Sessao.segundosRestantes(agora)`, usado pelo controller para calcular a validade dos tokens.
- Backend: remover `duracaoSessao` e adaptar as chamadas.

**Testes:**
- Deve definir a expiração da sessão em 7 dias a partir da criação.
- Deve calcular os segundos restantes até a expiração.
- Deve lançar erro ao renovar uma sessão inexistente, revogada ou expirada.
- Deve retornar se a sessão foi revogada ao encerrar.

**Commit:** `refactor(sessoes): padronizar casos de uso e definir duracao no dominio`

---

## T9 — Renomear `CriptografiaRepositorio` para `ProvedorHashSenha`

**Problema:** não é um repositório, e bcrypt gera hash, não criptografa.

**O que fazer:**
- `usuarios/provedores/criptografia.repositorio.ts` → `usuarios/provedores/hash-senha.provedor.ts`, interface `ProvedorHashSenha` com `gerar(senha)` e `comparar(senha, hash)`.
- Backend: `bcrypt.repositorio.ts` → `bcrypt-hash-senha.ts` (`BcryptHashSenha`).
- Atualizar casos de uso, testes, mocks do backend e a skill `caso-de-uso`.

**Pronto quando:** nenhuma referência a `CriptografiaRepositorio` ou `criptografar` restar no código.

**Commit:** `refactor(usuarios): renomear provedor de hash de senha`

---

## T10 — Limpeza e documentação

**O que fazer:**
- Remover o que ficou sem uso depois da T5 (decisão D7): `Email.parteLocal`, `Email.dominio`, getters `$...` e os testes correspondentes.
- Atualizar `docs/ARQUITETURA.md` (estrutura de pastas, novos erros, regras de autorização e de último administrador, sessão), as skills `entidade` e `caso-de-uso` (métodos de comportamento, `atualizar`, verificação de autorização) e a coleção Bruno, se alguma resposta mudou.
- Apagar este plano ou marcá-lo como concluído.

**Commit:** `docs(modulos): atualizar documentacao apos revisao do dominio`

---

## Fora do escopo

- Unicidade de e-mail sem diferenciar maiúsculas no banco (índice em `lower(email)`): a T2 já garante dados normalizados; o índice pode ser adicionado depois como proteção extra.
- Transação para a regra do último administrador (ver T7).
- Ajustes na aplicação web.
