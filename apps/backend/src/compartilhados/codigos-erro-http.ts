/** Códigos de erro que só existem na camada HTTP. Os códigos do domínio ficam em `constantes-erros` de `@soluna/modulos`. */
const codigosErroHttp = {
    /** Corpo, parâmetros ou query fora da forma esperada (Zod). */
    DADOS_INVALIDOS: 'DADOS_INVALIDOS',
    /** JWT ausente, malformado, expirado ou com conteúdo inesperado. */
    TOKEN_INVALIDO: 'TOKEN_INVALIDO',
    /** Limite de tentativas excedido (429); o cabeçalho `retry-after` diz em quantos segundos tentar de novo. */
    MUITAS_TENTATIVAS: 'MUITAS_TENTATIVAS',
    /** Outros erros 4xx do Fastify, como JSON malformado. */
    REQUISICAO_INVALIDA: 'REQUISICAO_INVALIDA',
    /** Erro inesperado; os detalhes vão só para o log. */
    ERRO_INTERNO: 'ERRO_INTERNO'
} as const

export default codigosErroHttp
