import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test, vi } from 'vitest'
import { Rotas } from '@/app/rotas'
import type { PerfilUsuario } from '@/funcionalidades/perfil/perfil.api'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { erroApi, perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

// A página inicial ainda é a demonstração do TailAdmin (gráficos que não rodam no jsdom); a F9 a substitui.
vi.mock('@/funcionalidades/inicio/inicio.pagina', () => ({ default: () => <h1>Início</h1> }))

const perfilMembro: PerfilUsuario = { ...perfilAna, nomeCompleto: 'Bruno Lima', permissao: 'MEMBRO' }

function comSessao(perfil: PerfilUsuario = perfilAna) {
  servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfil, 'token'))
}

function renderizar(rota: string) {
  return renderizarComProvedores(<Rotas />, { rota })
}

describe('Rotas', () => {
  test('Deve levar ao login quem abre o painel sem sessão', async () => {
    servidorApi.use(respostas.semSessao())
    renderizar('/usuarios')
    expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeInTheDocument()
  })

  test('Deve levar ao início quem já tem sessão e abre o login', async () => {
    comSessao()
    renderizar('/login')
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument()
  })

  test('Deve entrar pelo login e abrir o painel com o nome de quem entrou', async () => {
    servidorApi.use(respostas.semSessao(), respostas.loginAceito('token-login'), respostas.perfil(perfilAna, 'token-login'))
    renderizar('/login')
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await usuario.type(screen.getByLabelText('Senha'), 'segredo')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ana Souza' })).toBeInTheDocument()
  })

  test('Deve informar e-mail ou senha inválidos quando o login é recusado', async () => {
    servidorApi.use(respostas.semSessao(), http.post('/api/autenticacao/login', () => erroApi(401, 'CREDENCIAIS_INVALIDAS', 'Credenciais inválidas')))
    renderizar('/login')
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByLabelText('E-mail'), 'pessoa@exemplo.com')
    await usuario.type(screen.getByLabelText('Senha'), 'incorreta')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.')
  })

  test('Deve oferecer nova tentativa quando o servidor não responde ao restaurar a sessão', async () => {
    servidorApi.use(http.post('/api/autenticacao/renovar', () => HttpResponse.error()))
    renderizar('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível verificar sua sessão.')
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })

  test('Deve mostrar o menu de usuários a administradores e escondê-lo de quem é MEMBRO', async () => {
    comSessao(perfilAna)
    const administrador = renderizar('/perfil')
    const menuAdministrador = await screen.findByRole('navigation', { name: 'Menu principal' })
    expect(within(menuAdministrador).getByRole('link', { name: 'Usuários' })).toBeInTheDocument()
    administrador.unmount()

    comSessao(perfilMembro)
    renderizar('/perfil')
    const menuMembro = await screen.findByRole('navigation', { name: 'Menu principal' })
    expect(within(menuMembro).getByRole('link', { name: 'Início' })).toBeInTheDocument()
    expect(within(menuMembro).queryByRole('link', { name: 'Usuários' })).not.toBeInTheDocument()
  })

  test('Deve mostrar acesso negado a quem é MEMBRO em rota de administrador', async () => {
    comSessao(perfilMembro)
    renderizar('/usuarios')
    expect(await screen.findByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument()
  })

  test('Deve abrir a página de usuários para administradores', async () => {
    comSessao(perfilAna)
    renderizar('/usuarios')
    expect(await screen.findByRole('heading', { name: 'Usuários' })).toBeInTheDocument()
  })

  test('Deve mostrar página não encontrada em endereço desconhecido', async () => {
    comSessao()
    renderizar('/endereco-que-nao-existe')
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
  })

  test('Deve abrir o perfil e sair pelo menu da conta', async () => {
    comSessao()
    servidorApi.use(respostas.logoutAceito())
    renderizar('/')
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Ana Souza' }))
    await usuario.click(screen.getByRole('menuitem', { name: 'Meu perfil' }))
    expect(await screen.findByRole('heading', { name: 'Meu perfil' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Ana Souza' }))
    await usuario.click(screen.getByRole('menuitem', { name: 'Sair' }))
    expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeInTheDocument()
  })

  test('Deve avisar quando não consegue sair e manter a sessão', async () => {
    comSessao()
    servidorApi.use(http.post('/api/autenticacao/logout', () => HttpResponse.error()))
    renderizar('/perfil')
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Ana Souza' }))
    await usuario.click(screen.getByRole('menuitem', { name: 'Sair' }))
    expect(await screen.findByText(/Não foi possível sair\./)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Meu perfil' })).toBeInTheDocument()
  })
})
