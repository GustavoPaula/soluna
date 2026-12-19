import { aguardarRenovacao, comTravaDeSessao, definirTokenAcesso, limparTokenAcesso, renovarTokenAcesso, requisitar } from '@/compartilhados/api/cliente-http'

/** Entra com e-mail e senha. O servidor grava o cookie de renovação; o token de acesso fica em memória. */
export async function entrar(email: string, senha: string) {
  const { accessToken } = await requisitar<{ accessToken: string }>('/autenticacao/login', { metodo: 'POST', corpo: { email, senha }, publica: true })
  definirTokenAcesso(accessToken)
}

/** Recupera a sessão ao abrir a aplicação, a partir do cookie de renovação. Falha com 401 se não houver sessão. */
export async function restaurarSessao() {
  await renovarTokenAcesso()
}

/** Encerra a sessão no servidor (remove o cookie) e descarta o token de acesso. */
export async function sair() {
  await aguardarRenovacao()
  await comTravaDeSessao(() => requisitar<void>('/autenticacao/logout', { metodo: 'POST', publica: true }))
  limparTokenAcesso()
}
