type Tokens = { accessToken: string }

export class ErroApi extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem) }
}

async function requisicao<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await fetch(`/api${caminho}`, { ...opcoes, credentials: 'same-origin' })
  if (!resposta.ok) {
    const dados = await resposta.json().catch(() => null)
    throw new ErroApi(resposta.status, dados?.mensagem || 'Não foi possível concluir a operação.')
  }
  return resposta.status === 204 ? undefined as T : resposta.json()
}

export function login(email: string, senha: string) {
  return requisicao<Tokens>('/autenticacao/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, senha }),
  })
}

let renovacao: Promise<Tokens> | undefined
export function renovar() {
  if (!renovacao) {
    const executar = () => requisicao<Tokens>('/autenticacao/renovar', { method: 'POST' })
    // O servidor rotaciona o cookie a cada renovação; abas devem renovar em sequência.
    renovacao = (navigator.locks ? navigator.locks.request('soluna-renovacao', executar) : executar())
      .finally(() => { renovacao = undefined })
  }
  return renovacao
}

export async function logout() {
  if (renovacao) await renovacao.catch(() => undefined)
  const executar = () => requisicao<void>('/autenticacao/logout', { method: 'POST' })
  return navigator.locks ? navigator.locks.request('soluna-renovacao', executar) : executar()
}
