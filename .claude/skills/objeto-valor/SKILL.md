---
name: objeto-valor
description: Cria objetos de valor do Soluna (arquivos *.ov.ts no modelo do contexto ou em modulos/src/compartilhados) a partir do nome e das validações informados. Use quando o usuário pedir para criar um objeto de valor.
---

# Objeto de valor

Para criar um objeto de valor, obtenha do usuário o nome e as validações desejadas. Se qualquer um deles estiver ausente ou as regras forem ambíguas, peça as informações necessárias antes de implementar; não invente validações.

Leia `modulos/src/compartilhados/id.ov.ts` e `modulos/src/compartilhados/objeto-valor.ts` para seguir o padrão atual do projeto. Crie o arquivo em `modulos/src/<contexto>/modelo` quando só um contexto usar o objeto de valor, ou em `modulos/src/compartilhados` quando mais de um contexto o usar (como `Id` e `Email`). Se o contexto não estiver claro, pergunte ao usuário. Use o nome informado convertido para kebab-case e o sufixo `.ov.ts` (por exemplo, Nome Completo → `nome-completo.ov.ts`).

Exporte a classe com nome em PascalCase e faça-a estender `ObjetoValor<Classe, TipoDoValor>`. Conforme `id.ov.ts`, use construtor privado, método `public static criar` que valida antes de retornar uma nova instância e método `private static validar` com as regras informadas. Adapte os tipos e parâmetros ao objeto solicitado; não copie a geração ou normalização de UUID do exemplo sem que seja pertinente.

Siga os padrões existentes de erros de validação do projeto e acrescente as constantes necessárias em `modulos/src/compartilhados/erros/constantes-erros.ts`. Verifique o comportamento das regras solicitadas com testes na pasta equivalente em `modulos/test/modulos` (`<contexto>` ou `compartilhados`), seguindo as instruções de testes do `AGENTS.md`.
