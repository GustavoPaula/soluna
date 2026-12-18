import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import Aplicacao from '@/app/aplicacao'
import { servidorApi } from '@/test/suporte/servidor-api'

function semSessao() {
  servidorApi.use(http.post('/api/autenticacao/renovar', () => HttpResponse.json({ codigo: 'TOKEN_INVALIDO', mensagem: 'Token inválido.' }, { status: 401 })))
}

function renderizar(caminho: string) {
  return render(<MemoryRouter initialEntries={[caminho]}><Aplicacao /></MemoryRouter>)
}

describe('Aplicação', () => {
  test('Deve levar ao login quem abre o painel sem sessão', async () => {
    semSessao()
    renderizar('/')
    expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeInTheDocument()
  })

  test('Deve informar e-mail ou senha inválidos quando o login é recusado', async () => {
    semSessao()
    servidorApi.use(http.post('/api/autenticacao/login', () => HttpResponse.json({ codigo: 'CREDENCIAIS_INVALIDAS', mensagem: 'Credenciais inválidas.' }, { status: 401 })))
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
})
