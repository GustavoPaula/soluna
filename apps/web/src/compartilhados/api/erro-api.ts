/** Código usado quando o servidor nem respondeu (rede fora, backend desligado). */
export const SEM_CONEXAO = 'SEM_CONEXAO'

/** Falha de uma chamada à API, com o formato que o backend devolve: `{ codigo, mensagem }`. */
export class ErroApi extends Error {
  constructor(
    /** Status HTTP; 0 quando não houve resposta. */
    readonly status: number,
    readonly codigo: string,
    mensagem: string,
    /** Segundos indicados no cabeçalho `retry-after` (ex.: muitas tentativas de login). */
    readonly tentarEmSegundos: number | undefined = undefined,
  ) {
    super(mensagem)
    this.name = 'ErroApi'
  }
}

export function ehErroApi(erro: unknown, codigo?: string): erro is ErroApi {
  return erro instanceof ErroApi && (codigo === undefined || erro.codigo === codigo)
}
