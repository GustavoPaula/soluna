import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test, vi } from 'vitest'
import { Rotas } from '@/app/rotas'
import { requisitar } from '@/compartilhados/api/cliente-http'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { erroApi, perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

// A página inicial ainda é a demonstração do TailAdmin (gráficos que não rodam no jsdom); a F9 a substitui.
vi.mock('@/funcionalidades/inicio/inicio.pagina', () => ({ default: () => <h1>Início</h1> }))

async function preencherEEntrar(email = 'ana@exemplo.com', senha = 'segredo') {
  const usuario = userEvent.setup()
  const campoEmail = await screen.findByLabelText('E-mail')
  if (email) await usuario.type(campoEmail, email)
  if (senha) await usuario.type(screen.getByLabelText('Senha'), senha)
  await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
  return usuario
}

describe('Login', () => {
  test('Deve pedir e-mail e senha sem chamar a API', async () => {
    const login = vi.fn(() => HttpResponse.json({ accessToken: 'x' }))
    servidorApi.use(respostas.semSessao(), http.post('/api/autenticacao/login', login))
    renderizarComProvedores(<Rotas />, { rota: '/login' })
    await preencherEEntrar('', '')
    expect(await screen.findByText('Informe o e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Informe a senha.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveFocus()
    expect(login).not.toHaveBeenCalled()
  })

  test('Deve recusar e-mail fora do formato antes de enviar', async () => {
    servidorApi.use(respostas.semSessao())
    renderizarComProvedores(<Rotas />, { rota: '/login' })
    await preencherEEntrar('ana.exemplo.com', 'segredo')
    expect(await screen.findByText('Informe um e-mail válido, como nome@empresa.com.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  test('Deve enviar o e-mail sem espaços nas pontas', async () => {
    let corpo: unknown
    servidorApi.use(
      respostas.semSessao(),
      respostas.perfil(perfilAna, 'token-login'),
      http.post('/api/autenticacao/login', async ({ request }) => {
        corpo = await request.json()
        return HttpResponse.json({ accessToken: 'token-login' })
      }),
    )
    renderizarComProvedores(<Rotas />, { rota: '/login' })
    await preencherEEntrar('  ana@exemplo.com  ', 'segredo')
    await screen.findByRole('heading', { name: 'Início' })
    expect(corpo).toEqual({ email: 'ana@exemplo.com', senha: 'segredo' })
  })

  test('Deve mostrar "E-mail ou senha inválidos" para credenciais recusadas e limpar a senha', async () => {
    servidorApi.use(respostas.semSessao(), http.post('/api/autenticacao/login', () => erroApi(401, 'CREDENCIAIS_INVALIDAS', 'Credenciais inválidas')))
    renderizarComProvedores(<Rotas />, { rota: '/login' })
    await preencherEEntrar('ana@exemplo.com', 'incorreta')
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.')
    expect(screen.getByLabelText('Senha')).toHaveValue('')
    expect(screen.getByLabelText('Senha')).toHaveFocus()
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com')
  })

  test('Deve informar quanto tempo esperar após muitas tentativas', async () => {
    servidorApi.use(respostas.semSessao(), http.post('/api/autenticacao/login', () => erroApi(429, 'MUITAS_TENTATIVAS', 'Muitas tentativas', { 'retry-after': '50' })))
    renderizarComProvedores(<Rotas />, { rota: '/login' })
    await preencherEEntrar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Tente novamente em 50 segundos.')
  })

  test('Deve avisar quando o servidor não responde ao entrar', async () => {
    servidorApi.use(respostas.semSessao(), http.post('/api/autenticacao/login', () => new HttpResponse('Bad Gateway', { status: 502 })))
    renderizarComProvedores(<Rotas />, { rota: '/login' })
    await preencherEEntrar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.')
  })

  test('Deve voltar para a página pedida depois de entrar', async () => {
    servidorApi.use(respostas.semSessao(), respostas.loginAceito('token-login'), respostas.perfil(perfilAna, 'token-login'))
    renderizarComProvedores(<Rotas />, { rota: '/usuarios?pagina=2' })
    expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeInTheDocument()
    await preencherEEntrar()
    expect(await screen.findByRole('heading', { name: 'Usuários' })).toBeInTheDocument()
  })

  test('Deve ir ao início ao entrar de novo depois de sair, sem voltar à página anterior', async () => {
    servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfilAna, 'token'), respostas.logoutAceito())
    renderizarComProvedores(<Rotas />, { rota: '/usuarios' })
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Ana Souza' }))
    await usuario.click(screen.getByRole('menuitem', { name: 'Sair' }))
    expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeInTheDocument()
    expect(screen.queryByText(/Sua sessão expirou/)).not.toBeInTheDocument()

    servidorApi.use(respostas.loginAceito('token'))
    await preencherEEntrar()
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument()
  })

  test('Deve avisar que a sessão expirou quando o servidor a encerra durante o uso', async () => {
    servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfilAna, 'token'))
    renderizarComProvedores(<Rotas />, { rota: '/perfil' })
    await screen.findByRole('heading', { name: 'Meu perfil' })
    servidorApi.use(http.get('/api/usuarios', () => erroApi(401, 'SESSAO_INVALIDA')))
    await expect(requisitar('/usuarios')).rejects.toMatchObject({ codigo: 'SESSAO_INVALIDA' })
    expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Sua sessão expirou. Entre novamente para continuar.')

    servidorApi.use(respostas.loginAceito('token'))
    await preencherEEntrar()
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Meu perfil' })).toBeInTheDocument())
  })
})
