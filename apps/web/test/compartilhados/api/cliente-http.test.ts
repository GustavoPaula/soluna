import { http, HttpResponse } from 'msw'
import { describe, expect, test, vi } from 'vitest'
import { aoEncerrarSessao, definirTokenAcesso, requisitar } from '@/compartilhados/api/cliente-http'
import { ErroApi, SEM_CONEXAO } from '@/compartilhados/api/erro-api'
import { servidorApi } from '@/test/suporte/servidor-api'
import { erroApi, perfilAna, respostas } from '@/test/suporte/respostas-api'

describe('Cliente HTTP', () => {
  test('Deve enviar o token de acesso nas rotas protegidas', async () => {
    servidorApi.use(respostas.perfil(perfilAna, 'token-atual'))
    definirTokenAcesso('token-atual')
    await expect(requisitar('/usuarios/perfil')).resolves.toEqual(perfilAna)
  })

  test('Deve renovar o token e repetir a requisição uma única vez quando ele expira', async () => {
    const renovar = vi.fn(() => HttpResponse.json({ accessToken: 'token-novo' }))
    const perfil = vi.fn(({ request }: { request: Request }) =>
      request.headers.get('Authorization') === 'Bearer token-novo' ? HttpResponse.json(perfilAna) : erroApi(401, 'TOKEN_INVALIDO'))
    servidorApi.use(http.post('/api/autenticacao/renovar', renovar), http.get('/api/usuarios/perfil', perfil))
    definirTokenAcesso('token-expirado')
    await expect(requisitar('/usuarios/perfil')).resolves.toEqual(perfilAna)
    expect(renovar).toHaveBeenCalledTimes(1)
    expect(perfil).toHaveBeenCalledTimes(2)
  })

  test('Deve compartilhar uma única renovação entre requisições simultâneas', async () => {
    const renovar = vi.fn(() => HttpResponse.json({ accessToken: 'token-novo' }))
    servidorApi.use(http.post('/api/autenticacao/renovar', renovar), respostas.perfil(perfilAna, 'token-novo'))
    definirTokenAcesso('token-expirado')
    await Promise.all([requisitar('/usuarios/perfil'), requisitar('/usuarios/perfil'), requisitar('/usuarios/perfil')])
    expect(renovar).toHaveBeenCalledTimes(1)
  })

  test('Deve encerrar a sessão quando a renovação é recusada', async () => {
    const encerrada = vi.fn()
    const cancelar = aoEncerrarSessao(encerrada)
    servidorApi.use(respostas.semSessao(), http.get('/api/usuarios/perfil', () => erroApi(401, 'TOKEN_INVALIDO')))
    definirTokenAcesso('token-expirado')
    await expect(requisitar('/usuarios/perfil')).rejects.toMatchObject({ status: 401 })
    expect(encerrada).toHaveBeenCalledTimes(1)
    cancelar()
  })

  test('Deve encerrar a sessão sem renovar quando a sessão foi revogada', async () => {
    const encerrada = vi.fn()
    const cancelar = aoEncerrarSessao(encerrada)
    const renovar = vi.fn(() => HttpResponse.json({ accessToken: 'x' }))
    servidorApi.use(http.post('/api/autenticacao/renovar', renovar), http.get('/api/usuarios/perfil', () => erroApi(401, 'SESSAO_INVALIDA')))
    definirTokenAcesso('token')
    await expect(requisitar('/usuarios/perfil')).rejects.toMatchObject({ codigo: 'SESSAO_INVALIDA' })
    expect(encerrada).toHaveBeenCalledTimes(1)
    expect(renovar).not.toHaveBeenCalled()
    cancelar()
  })

  test('Deve devolver o código e a mensagem que a API informa no erro', async () => {
    servidorApi.use(http.post('/api/usuarios', () => erroApi(409, 'EMAIL_JA_CADASTRADO', 'O e-mail já está cadastrado')))
    definirTokenAcesso('token')
    await expect(requisitar('/usuarios', { metodo: 'POST', corpo: {} })).rejects.toEqual(new ErroApi(409, 'EMAIL_JA_CADASTRADO', 'O e-mail já está cadastrado'))
  })

  test('Deve ler o tempo de espera do cabeçalho retry-after', async () => {
    servidorApi.use(http.post('/api/autenticacao/login', () => erroApi(429, 'MUITAS_TENTATIVAS', 'Muitas tentativas.', { 'retry-after': '42' })))
    await expect(requisitar('/autenticacao/login', { metodo: 'POST', corpo: {}, publica: true })).rejects.toMatchObject({ status: 429, tentarEmSegundos: 42 })
  })

  test('Deve informar falta de conexão quando o servidor não responde', async () => {
    servidorApi.use(http.get('/api/saude', () => HttpResponse.error()))
    await expect(requisitar('/saude', { publica: true })).rejects.toMatchObject({ status: 0, codigo: SEM_CONEXAO })
  })

  test('Deve informar falta de conexão quando o proxy responde no lugar do servidor', async () => {
    servidorApi.use(http.get('/api/saude', () => new HttpResponse('Bad Gateway', { status: 502 })))
    await expect(requisitar('/saude', { publica: true })).rejects.toMatchObject({ status: 502, codigo: SEM_CONEXAO })
  })

  test('Deve montar a consulta ignorando parâmetros vazios', async () => {
    const listar = vi.fn(({ request }: { request: Request }) => HttpResponse.json({ busca: new URL(request.url).search }))
    servidorApi.use(http.get('/api/usuarios', listar))
    definirTokenAcesso('token')
    await expect(requisitar('/usuarios', { consulta: { limite: 20, cursor: undefined } })).resolves.toEqual({ busca: '?limite=20' })
  })
})
