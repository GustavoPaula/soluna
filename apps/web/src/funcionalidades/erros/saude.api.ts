/** Situação do servidor segundo `GET /saude`. */
export type SituacaoServidor = 'no-ar' | 'banco-indisponivel' | 'sem-resposta'

/**
 * Pergunta ao backend se ele consegue atender. Chama o `fetch` direto, e não o `requisitar`, porque o cliente HTTP
 * trata qualquer 503 sem `codigo` como "sem conexão", e aqui o 503 com `{ status: 'indisponivel' }` quer dizer que o
 * backend está no ar e o banco de dados não respondeu.
 */
export async function verificarSaude(): Promise<SituacaoServidor> {
  try {
    const resposta = await fetch('/api/saude', { credentials: 'same-origin' })
    const dados: { status?: string } | null = await resposta.json().catch(() => null)
    if (resposta.ok && dados?.status === 'ok') return 'no-ar'
    if (resposta.status === 503 && dados?.status === 'indisponivel') return 'banco-indisponivel'
    return 'sem-resposta'
  } catch {
    return 'sem-resposta'
  }
}
