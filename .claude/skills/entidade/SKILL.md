---
name: entidade
description: Cria entidades de domínio do Soluna (modulos/src/<contexto>/modelo) a partir do nome, atributos e objetos de valor informados. Use quando o usuário pedir para criar uma entidade.
---

# Entidade

Para criar uma entidade, obtenha do usuário o nome, os atributos e os objetos de valor que validam cada atributo. Se faltar alguma dessas informações ou o vínculo entre atributo e objeto de valor estiver ambíguo, peça os dados necessários antes de implementar; não invente regras de validação.

Leia `modulos/src/usuarios/modelo/usuario.entidade.ts` e `modulos/src/compartilhados/entidade.ts` para seguir o padrão atual do projeto. Inspecione os objetos de valor informados para usar suas APIs e tipos corretamente. Se algum objeto de valor necessário não existir ou não puder validar o atributo como solicitado, peça esclarecimento antes de prosseguir.

Crie a entidade em `modulos/src/<nome-no-plural>/modelo/<nome-no-singular>.entidade.ts`, usando nomes em kebab-case. Por exemplo, Usuario fica em `modulos/src/usuarios/modelo/usuario.entidade.ts`. Reutilize diretórios existentes quando apropriado e preserve arquivos existentes. Exporte a classe com nome em PascalCase e adapte a interface de propriedades e a herança ao modelo de usuário e aos atributos informados. Não copie comportamentos específicos de usuário, como tratamento de senha, para entidades que não os necessitem.

Siga o padrão de `Usuario`: use construtor privado que chama `super(propriedades)` e valida cada atributo com o objeto de valor correspondente (`ObjetoValor.criar(valor).valor`), e exponha `static criar(propriedades)` que retorna a nova instância. Como `Entidade.clonar` chama o construtor, a entidade clonada é validada novamente, preservando a identidade e os demais atributos; não é necessário sobrescrever `clonar`. Coloque as regras de negócio da entidade em métodos: consultas como `estaAtivo()` e alterações como `alterarEmail(novo)` ou `desativar(agora)`, que retornam uma nova instância validada via `clonar` sem modificar a original. Implemente apenas os comportamentos pedidos pelo usuário.

Verifique a entidade com testes em `modulos/test/modulos/<nome-no-plural>`, incluindo a rejeição de atributos inválidos na criação, nos métodos de alteração e ao clonar, e execute as verificações apropriadas do projeto. Siga as instruções de testes do `AGENTS.md`.
