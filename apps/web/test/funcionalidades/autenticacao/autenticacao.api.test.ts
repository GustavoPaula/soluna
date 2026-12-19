import { http, HttpResponse } from 'msw'
import { describe, expect, test, vi } from 'vitest'
import { requisitar } from '@/compartilhados/api/cliente-http'
import { entrar, sair } from '@/funcionalidades/autenticacao/autenticacao.api'
import { servidorApi } from '@/test/suporte/servidor-api'
import { perfilAna, respostas } from '@/test/suporte/respostas-api'

describe('API de autenticação', () => {
  test('Deve enviar as credenciais e usar o token recebido nas rotas protegidas', async () => {
    const login = vi.fn(async ({ request }: { request: Request }) => {
      expect(await request.json()).toEqual({ email: 'ana@exemplo.com', senha: 'segredo' })
      return HttpResponse.json({ accessToken: 'token-login' })
    })
    servidorApi.use(http.post('/api/autenticacao/login', login), respostas.perfil(perfilAna, 'token-login'))
    await entrar('ana@exemplo.com', 'segredo')
    await expect(requisitar('/usuarios/perfil')).resolves.toEqual(perfilAna)
  })

  test('Deve descartar o token de acesso ao sair', async () => {
    servidorApi.use(respostas.loginAceito('token-login'), respostas.logoutAceito(), respostas.semSessao(), respostas.perfil(perfilAna, 'token-login'))
    await entrar('ana@exemplo.com', 'segredo')
    await sair()
    await expect(requisitar('/usuarios/perfil')).rejects.toMatchObject({ status: 401 })
  })
})
