import { afterEach, describe, expect, test, vi } from 'vitest'
import { ErroApi, login, renovar } from '@/funcionalidades/autenticacao/sessao'

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('Sessão', () => {
  test('Deve enviar as credenciais para a rota de login', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ accessToken: 'token' }), { status: 200 }))
    vi.stubGlobal('fetch', fetch)
    await expect(login('pessoa@exemplo.com', 'senha')).resolves.toEqual({ accessToken: 'token' })
    expect(fetch).toHaveBeenCalledWith('/api/autenticacao/login', expect.objectContaining({ method: 'POST', credentials: 'same-origin', body: JSON.stringify({ email: 'pessoa@exemplo.com', senha: 'senha' }) }))
  })

  test('Deve compartilhar uma única renovação entre chamadas simultâneas', async () => {
    vi.stubGlobal('navigator', {})
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ accessToken: 'novo' }), { status: 200 }))
    vi.stubGlobal('fetch', fetch)
    const resultado = await Promise.all([renovar(), renovar()])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(resultado).toEqual([{ accessToken: 'novo' }, { accessToken: 'novo' }])
  })

  test('Deve informar o status quando o servidor rejeita as credenciais', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ mensagem: 'Credenciais inválidas.' }), { status: 401 })))
    await expect(login('pessoa@exemplo.com', 'incorreta')).rejects.toEqual(new ErroApi(401, 'Credenciais inválidas.'))
  })
})
