---
name: caso-de-uso
description: Cria casos de uso no domínio do Soluna (modulos/src/<modulo>/casos-de-uso) a partir dos dados de entrada e do tipo de retorno informados. Use quando o usuário pedir para criar ou implementar um caso de uso.
---

# Caso de uso

Para criar um caso de uso, obtenha do usuário o nome ou objetivo, os dados de entrada e o tipo de retorno, incluindo `void` quando não houver retorno. Se algum desses dados estiver ausente ou o comportamento necessário estiver ambíguo, peça as informações necessárias antes de implementar; não invente regras de negócio. Identifique o módulo pelo pedido ou pelo código existente e esclareça se não for possível determiná-lo.

Leia `modulos/src/usuarios/casos-de-uso/adicionar-usuario.caso.de.uso.ts` e `modulos/src/compartilhados/caso-de-uso.ts`, além das entidades, objetos de valor e interfaces de provedores pertinentes ao caso solicitado. Crie o arquivo em `modulos/src/<modulo>/casos-de-uso/<nome-em-kebab-case>.caso.de.uso.ts`, seguindo as convenções existentes.

Exporte uma classe padrão com nome em PascalCase e sufixo `CasoDeUso`. Siga o padrão de todos os casos de uso do projeto: exporte `type DadosEntrada` com os dados de entrada em um único objeto, implemente `CasoDeUso<DadosEntrada, Saida>` e exponha `async executar(dados: DadosEntrada, idUsuarioLogado?: string)`. O identificador de quem faz a operação chega por `idUsuarioLogado`, nunca dentro de `DadosEntrada`. Injete pelo construtor os repositórios e provedores necessários, programando contra interfaces; reutilize os existentes ou adapte-os quando o comportamento exigir.

Coloque as regras de comportamento na entidade (por exemplo, `usuario.alterarEmail(...)` ou `usuario.desativar(agora)`) e grave o resultado com o repositório (por exemplo, `repositorio.atualizar(usuario)`). Para autorização e usuário ativo, reutilize `exigirAdministrador`, `buscarUsuarioAtivo` e `impedirRemocaoUltimoAdministrador` de `modulos/src/usuarios/casos-de-uso/verificacoes-usuario.ts`; a regra de autorização deve ficar no caso de uso, mesmo que o backend também a verifique. Use entidades, objetos de valor e erros existentes (`ErroRegraNegocio` para operações inválidas no estado atual). Adapte o fluxo ao caso de uso: não copie validações, consulta por e-mail ou geração de hash de senha do exemplo quando não forem pertinentes.

Implemente testes em `modulos/test/modulos/<modulo>` dos comportamentos e regras solicitados, incluindo falhas relevantes e interações com dependências, e execute as verificações apropriadas do projeto. Siga as instruções de testes do `AGENTS.md`.
