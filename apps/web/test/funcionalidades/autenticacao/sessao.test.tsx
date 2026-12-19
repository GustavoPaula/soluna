import { act, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import { requisitar } from '@/compartilhados/api/cliente-http'
import { ehAdministrador, useSessao } from '@/funcionalidades/autenticacao/sessao.logica'
import { servidorApi } from '@/test/suporte/servidor-api'
import { renderizarHookComProvedores } from '@/test/suporte/provedores-teste'
import { erroApi, perfilAna, respostas } from '@/test/suporte/respostas-api'

describe('Sessão', () => {
  test('Deve restaurar a sessão e carregar o perfil ao abrir a aplicação', async () => {
    servidorApi.use(respostas.renovacaoAceita('token-renovado'), respostas.perfil(perfilAna, 'token-renovado'))
    const { result } = renderizarHookComProvedores(useSessao)
    expect(result.current.estado).toBe('verificando')
    await waitFor(() => expect(result.current.estado).toBe('autenticada'))
    expect(result.current.usuario).toEqual(perfilAna)
    expect(result.current.ehAdministrador).toBe(true)
  })

  test('Deve ficar sem sessão quando não há cookie de renovação válido', async () => {
    servidorApi.use(respostas.semSessao())
    const { result } = renderizarHookComProvedores(useSessao)
    await waitFor(() => expect(result.current.estado).toBe('encerrada'))
    expect(result.current.usuario).toBeNull()
  })

  test('Deve ficar indisponível quando o servidor não responde e permitir nova tentativa', async () => {
    servidorApi.use(http.post('/api/autenticacao/renovar', () => HttpResponse.error()))
    const { result } = renderizarHookComProvedores(useSessao)
    await waitFor(() => expect(result.current.estado).toBe('indisponivel'))
    servidorApi.use(respostas.renovacaoAceita('token-renovado'), respostas.perfil(perfilAna, 'token-renovado'))
    act(() => result.current.tentarNovamente())
    await waitFor(() => expect(result.current.estado).toBe('autenticada'))
  })

  test('Deve entrar já com o perfil carregado e sair encerrando a sessão', async () => {
    servidorApi.use(respostas.semSessao(), respostas.loginAceito('token-login'), respostas.perfil(perfilAna, 'token-login'), respostas.logoutAceito())
    const { result } = renderizarHookComProvedores(useSessao)
    await waitFor(() => expect(result.current.estado).toBe('encerrada'))
    await act(() => result.current.entrar('ana@exemplo.com', 'segredo'))
    expect(result.current.estado).toBe('autenticada')
    expect(result.current.usuario?.nomeCompleto).toBe('Ana Souza')
    await act(() => result.current.sair())
    expect(result.current.estado).toBe('encerrada')
    expect(result.current.usuario).toBeNull()
  })

  test('Deve encerrar a sessão quando o servidor a revoga durante o uso', async () => {
    servidorApi.use(respostas.renovacaoAceita('token-renovado'), respostas.perfil(perfilAna, 'token-renovado'))
    const { result } = renderizarHookComProvedores(useSessao)
    await waitFor(() => expect(result.current.estado).toBe('autenticada'))
    servidorApi.use(http.get('/api/usuarios', () => erroApi(401, 'SESSAO_INVALIDA')))
    await act(() => expect(requisitar('/usuarios')).rejects.toMatchObject({ codigo: 'SESSAO_INVALIDA' }))
    expect(result.current.estado).toBe('encerrada')
  })

  test('Deve tratar ADMIN e SUPER como administradores e MEMBRO não', () => {
    expect(ehAdministrador('SUPER')).toBe(true)
    expect(ehAdministrador('ADMIN')).toBe(true)
    expect(ehAdministrador('MEMBRO')).toBe(false)
  })
})
