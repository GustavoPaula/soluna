import { ErroApi, SEM_CONEXAO } from './erro-api'

type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export type OpcoesRequisicao = {
  metodo?: Metodo
  /** Enviado como JSON. */
  corpo?: unknown
  /** Parâmetros de busca; valores `undefined` são ignorados. */
  consulta?: Record<string, string | number | undefined>
  /** Rota sem token de acesso (login, renovação, logout): não envia `Authorization` nem tenta renovar. */
  publica?: boolean
}

/** Nome da trava entre abas: o servidor troca o cookie a cada renovação, então abas renovam (e saem) uma de cada vez. */
export const TRAVA_SESSAO = 'soluna-renovacao'

// O token de acesso fica só em memória (nunca em localStorage). O de renovação fica no cookie httpOnly.
let tokenAcesso: string | null = null
let renovacao: Promise<string> | undefined
const ouvintesEncerramento = new Set<() => void>()

export function definirTokenAcesso(token: string) {
  tokenAcesso = token
}

export function limparTokenAcesso() {
  tokenAcesso = null
}

/** Avisa quando a sessão deixa de valer durante o uso. Devolve a função que cancela o aviso. */
export function aoEncerrarSessao(ouvinte: () => void) {
  ouvintesEncerramento.add(ouvinte)
  return () => {
    ouvintesEncerramento.delete(ouvinte)
  }
}

function encerrarSessao() {
  tokenAcesso = null
  ouvintesEncerramento.forEach((ouvinte) => ouvinte())
}

/** Executa sob a trava entre abas, quando o navegador oferece. */
export function comTravaDeSessao<T>(executar: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request(TRAVA_SESSAO, executar) : executar()
}

function montarUrl(caminho: string, consulta: OpcoesRequisicao['consulta']) {
  const parametros = new URLSearchParams()
  for (const [nome, valor] of Object.entries(consulta ?? {})) if (valor !== undefined) parametros.set(nome, String(valor))
  const busca = parametros.toString()
  return `/api${caminho}${busca ? `?${busca}` : ''}`
}

async function enviar(caminho: string, opcoes: OpcoesRequisicao) {
  const cabecalhos: Record<string, string> = {}
  if (opcoes.corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'
  if (!opcoes.publica && tokenAcesso) cabecalhos.Authorization = `Bearer ${tokenAcesso}`
  try {
    return await fetch(montarUrl(caminho, opcoes.consulta), {
      method: opcoes.metodo ?? 'GET',
      headers: cabecalhos,
      credentials: 'same-origin',
      ...(opcoes.corpo !== undefined && { body: JSON.stringify(opcoes.corpo) }),
    })
  } catch {
    throw new ErroApi(0, SEM_CONEXAO, 'Não foi possível conectar ao servidor.')
  }
}

async function lerErro(resposta: Response) {
  const dados: { codigo?: string; mensagem?: string } | null = await resposta.json().catch(() => null)
  const espera = Number(resposta.headers.get('retry-after'))
  // 502/503/504 sem o corpo da API: quem respondeu foi o proxy ou o balanceador, não o backend.
  if (!dados?.codigo && [502, 503, 504].includes(resposta.status)) return new ErroApi(resposta.status, SEM_CONEXAO, 'O servidor não respondeu.')
  return new ErroApi(
    resposta.status,
    dados?.codigo ?? 'ERRO_DESCONHECIDO',
    dados?.mensagem ?? 'Não foi possível concluir a operação.',
    Number.isFinite(espera) && espera > 0 ? espera : undefined,
  )
}

/**
 * Pede um novo token de acesso com o cookie de renovação. Chamadas simultâneas compartilham a mesma renovação,
 * e abas diferentes esperam a vez (o servidor rejeita um cookie que já foi trocado).
 */
export function renovarTokenAcesso(): Promise<string> {
  renovacao ??= comTravaDeSessao(async () => {
    const resposta = await enviar('/autenticacao/renovar', { metodo: 'POST', publica: true })
    if (!resposta.ok) throw await lerErro(resposta)
    const { accessToken } = (await resposta.json()) as { accessToken: string }
    tokenAcesso = accessToken
    return accessToken
  }).finally(() => {
    renovacao = undefined
  })
  return renovacao
}

/** Espera a renovação em andamento, se houver (ex.: antes de sair, para não usar um cookie já trocado). */
export async function aguardarRenovacao() {
  await renovacao?.catch(() => undefined)
}

/**
 * Chama a API em `/api`. Em rotas protegidas, envia o token de acesso; se ele expirou (`TOKEN_INVALIDO`), renova e repete
 * a requisição uma única vez. Se a sessão não vale mais, avisa os ouvintes de `aoEncerrarSessao`.
 */
export async function requisitar<T>(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
  let resposta = await enviar(caminho, opcoes)

  if (resposta.status === 401 && !opcoes.publica) {
    const erro = await lerErro(resposta)
    if (erro.codigo !== 'TOKEN_INVALIDO') {
      if (erro.codigo === 'SESSAO_INVALIDA') encerrarSessao()
      throw erro
    }
    try {
      await renovarTokenAcesso()
    } catch (falha) {
      if (falha instanceof ErroApi && falha.status === 401) encerrarSessao()
      throw falha
    }
    resposta = await enviar(caminho, opcoes)
    if (resposta.status === 401) {
      encerrarSessao()
      throw await lerErro(resposta)
    }
  }

  if (!resposta.ok) throw await lerErro(resposta)
  return (resposta.status === 204 ? undefined : await resposta.json()) as T
}
