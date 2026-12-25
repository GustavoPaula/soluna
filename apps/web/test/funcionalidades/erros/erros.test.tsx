import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Link, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Rotas } from '@/app/rotas'
import { ehFalhaAoCarregarPagina, INTERVALO_SAUDE_MS } from '@/funcionalidades/erros/erros.logica'
import { LimiteAplicacao, LimitePagina } from '@/funcionalidades/erros/erros.componente'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

let falhar = true
function PaginaInstavel() {
  if (falhar) throw new Error('Falha de teste')
  return <h1>Página recuperada</h1>
}

function PaginaQueNaoBaixa(): never {
  throw new TypeError('Failed to fetch dynamically imported module: http://localhost/assets/usuarios.pagina-abc.js')
}

const saude = {
  semResposta: () => http.get('/api/saude', () => HttpResponse.error()),
  bancoFora: () => http.get('/api/saude', () => HttpResponse.json({ status: 'indisponivel' }, { status: 503 })),
  noAr: () => http.get('/api/saude', () => HttpResponse.json({ status: 'ok' })),
}
const servidorFora = () => http.post('/api/autenticacao/renovar', () => HttpResponse.error())

describe('Falhas inesperadas', () => {
  beforeEach(() => {
    falhar = true
    // O React e o LimiteErro registram o erro no console; aqui ele é esperado.
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })
  afterEach(() => vi.restoreAllMocks())

  test('Deve mostrar "Algo deu errado" no lugar da página e desenhá-la de novo ao tentar outra vez', async () => {
    renderizarComProvedores(<LimitePagina><PaginaInstavel /></LimitePagina>)
    expect(screen.getByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/')

    falhar = false
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(screen.getByRole('heading', { name: 'Página recuperada' })).toBeInTheDocument()
  })

  test('Deve limpar o erro ao trocar de endereço', async () => {
    function Painel() {
      return (
        <>
          <Link to="/outra">Outra página</Link>
          <LimitePagina>
            <Routes>
              <Route path="/" element={<PaginaInstavel />} />
              <Route path="/outra" element={<h1>Outra página aberta</h1>} />
            </Routes>
          </LimitePagina>
        </>
      )
    }
    renderizarComProvedores(<Painel />)
    expect(screen.getByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('link', { name: 'Outra página' }))
    expect(screen.getByRole('heading', { name: 'Outra página aberta' })).toBeInTheDocument()
  })

  test('Deve pedir para recarregar quando o arquivo da página não baixa', () => {
    renderizarComProvedores(<LimitePagina><PaginaQueNaoBaixa /></LimitePagina>)
    expect(screen.getByRole('heading', { name: 'Não foi possível abrir a página' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recarregar a página' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()
  })

  test('Deve oferecer só recarregar quando a aplicação inteira falha', () => {
    renderizarComProvedores(<LimiteAplicacao><PaginaInstavel /></LimiteAplicacao>)
    expect(screen.getByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((botao) => botao.textContent)).toEqual(['Recarregar a página'])
  })

  test('Deve reconhecer a falha ao baixar uma página nas mensagens dos navegadores', () => {
    expect(ehFalhaAoCarregarPagina(new TypeError('Failed to fetch dynamically imported module: /assets/a.js'))).toBe(true) // Chrome
    expect(ehFalhaAoCarregarPagina(new TypeError('error loading dynamically imported module: /assets/a.js'))).toBe(true) // Firefox
    expect(ehFalhaAoCarregarPagina(new TypeError('Importing a module script failed.'))).toBe(true) // Safari
    expect(ehFalhaAoCarregarPagina(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(ehFalhaAoCarregarPagina('texto')).toBe(false)
  })
})

describe('Servidor indisponível', () => {
  test('Deve explicar que o servidor não respondeu e avisar que verifica de novo sozinha', async () => {
    servidorApi.use(servidorFora(), saude.semResposta())
    renderizarComProvedores(<Rotas />)
    expect(await screen.findByText('O servidor não respondeu. Verifique sua conexão com a internet. A página verifica de novo a cada 10 segundos.')).toBeInTheDocument()
    expect(document.title).toBe('Servidor indisponível | Soluna')
  })

  test('Deve dizer quando o servidor está no ar e o banco de dados não respondeu', async () => {
    servidorApi.use(servidorFora(), saude.bancoFora())
    renderizarComProvedores(<Rotas />)
    expect(await screen.findByText(/O servidor está no ar, mas o banco de dados não respondeu\./)).toBeInTheDocument()
  })

  test('Deve restaurar a sessão sozinha quando o servidor volta a responder', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      servidorApi.use(servidorFora(), saude.semResposta())
      renderizarComProvedores(<Rotas />)
      await screen.findByText(/O servidor não respondeu/)

      servidorApi.use(saude.noAr(), respostas.renovacaoAceita('token'), respostas.perfil(perfilAna, 'token'))
      await act(() => vi.advanceTimersByTimeAsync(INTERVALO_SAUDE_MS))
      expect(await screen.findByRole('heading', { name: 'Boas-vindas ao Soluna' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  test('Deve esperar o clique quando o servidor já respondia ao abrir a tela', async () => {
    let renovacoes = 0
    servidorApi.use(
      http.post('/api/autenticacao/renovar', () => {
        renovacoes += 1
        return HttpResponse.json({ codigo: 'ERRO_INTERNO', mensagem: 'Falhou' }, { status: 500 })
      }),
      saude.noAr(),
    )
    renderizarComProvedores(<Rotas />)
    expect(await screen.findByText('O servidor respondeu, mas não foi possível verificar sua sessão.')).toBeInTheDocument()
    await new Promise((resolver) => setTimeout(resolver, 50))
    expect(renovacoes).toBe(1)
  })
})

describe('Foco ao navegar', () => {
  test('Deve levar o foco para o conteúdo ao trocar de página, mas não ao abrir a primeira', async () => {
    servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfilAna, 'token'))
    renderizarComProvedores(<Rotas />)
    await screen.findByRole('heading', { name: 'Boas-vindas ao Soluna' })
    const conteudo = screen.getByRole('main')
    expect(conteudo).not.toHaveFocus()

    await userEvent.setup().click(screen.getByRole('link', { name: /Altere seu nome, e-mail e senha/ }))
    await screen.findByRole('heading', { name: 'Meu perfil' })
    await waitFor(() => expect(conteudo).toHaveFocus())
  })
})
