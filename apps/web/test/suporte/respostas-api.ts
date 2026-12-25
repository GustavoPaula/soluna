import { http, HttpResponse } from 'msw'
import type { PerfilUsuario } from '@/funcionalidades/perfil/perfil.api'

export const perfilAna: PerfilUsuario = { id: '0b6f2c1e-0000-4000-8000-000000000001', nomeCompleto: 'Ana Souza', email: 'ana@exemplo.com', permissao: 'SUPERVISOR' }

export function erroApi(status: number, codigo: string, mensagem = 'Falhou.', cabecalhos: Record<string, string> = {}) {
  return HttpResponse.json({ codigo, mensagem }, { status, headers: cabecalhos })
}

export const respostas = {
  semSessao: () => http.post('/api/autenticacao/renovar', () => erroApi(401, 'TOKEN_INVALIDO')),
  renovacaoAceita: (token = 'token-renovado') => http.post('/api/autenticacao/renovar', () => HttpResponse.json({ accessToken: token })),
  loginAceito: (token = 'token-login') => http.post('/api/autenticacao/login', () => HttpResponse.json({ accessToken: token })),
  logoutAceito: () => http.post('/api/autenticacao/logout', () => new HttpResponse(null, { status: 204 })),
  /** Perfil que exige o token informado, como o backend. */
  perfil: (perfil: PerfilUsuario = perfilAna, tokenEsperado?: string) =>
    http.get('/api/usuarios/perfil', ({ request }) => {
      const autorizacao = request.headers.get('Authorization')
      if (!autorizacao || (tokenEsperado && autorizacao !== `Bearer ${tokenEsperado}`)) return erroApi(401, 'TOKEN_INVALIDO')
      return HttpResponse.json(perfil)
    }),
}
