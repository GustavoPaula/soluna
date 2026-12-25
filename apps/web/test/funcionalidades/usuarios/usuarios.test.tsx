import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import { Rotas } from '@/app/rotas'
import type { UsuarioListado } from '@/funcionalidades/usuarios/usuarios.api'
import { podeGerenciar } from '@/funcionalidades/usuarios/usuarios.logica'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { erroApi, perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

const ana: UsuarioListado = { id: perfilAna.id, nomeCompleto: perfilAna.nomeCompleto, email: perfilAna.email, permissao: 'SUPERVISOR' }
const admin: UsuarioListado = { id: 'id-admin', nomeCompleto: 'Administrador Geral', email: 'admin@admin.com', permissao: 'ADMIN' }
const bruno: UsuarioListado = { id: 'id-bruno', nomeCompleto: 'Bruno Lima', email: 'bruno@exemplo.com', permissao: 'MEMBRO' }

/** Servidor com usuários em memória, paginado de `porPagina` em `porPagina` com o índice como cursor. */
function servidorUsuarios(iniciais: UsuarioListado[] = [admin, ana, bruno], porPagina = 20) {
  // Cópia dos objetos: as alterações de um teste não podem vazar para o seguinte.
  const usuarios = iniciais.map((u) => ({ ...u }))
  const requisicoes: { metodo: string; url: string; corpo?: unknown }[] = []
  servidorApi.use(
    respostas.renovacaoAceita('token'),
    respostas.perfil(perfilAna, 'token'),
    http.get('/api/usuarios', ({ request }) => {
      const url = new URL(request.url)
      requisicoes.push({ metodo: 'GET', url: url.pathname + url.search })
      const inicio = Number(url.searchParams.get('cursor') ?? 0)
      const pagina = usuarios.slice(inicio, inicio + porPagina)
      const proximo = inicio + porPagina < usuarios.length ? String(inicio + porPagina) : null
      return HttpResponse.json({ usuarios: pagina, proximoCursor: proximo, temProximaPagina: proximo !== null })
    }),
    http.post('/api/usuarios', async ({ request }) => {
      const corpo = (await request.json()) as Omit<UsuarioListado, 'id'> & { senha: string }
      requisicoes.push({ metodo: 'POST', url: '/usuarios', corpo })
      usuarios.push({ id: `id-${usuarios.length}`, nomeCompleto: corpo.nomeCompleto, email: corpo.email, permissao: corpo.permissao })
      return HttpResponse.json({ id: 'novo' }, { status: 201 })
    }),
    http.patch('/api/usuarios/:id/permissao', async ({ params, request }) => {
      const corpo = (await request.json()) as { novaPermissao: UsuarioListado['permissao'] }
      requisicoes.push({ metodo: 'PATCH', url: `/usuarios/${String(params.id)}/permissao`, corpo })
      const alvo = usuarios.find((u) => u.id === params.id)
      if (alvo) alvo.permissao = corpo.novaPermissao
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete('/api/usuarios/:id', ({ params }) => {
      requisicoes.push({ metodo: 'DELETE', url: `/usuarios/${String(params.id)}` })
      usuarios.splice(usuarios.findIndex((u) => u.id === params.id), 1)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return requisicoes
}

async function abrirUsuarios() {
  renderizarComProvedores(<Rotas />, { rota: '/usuarios' })
  await screen.findByRole('table', { name: 'Usuários ativos' })
  return userEvent.setup()
}

function linha(nome: string) {
  const celula = within(screen.getByRole('table', { name: 'Usuários ativos' })).getByText(nome)
  const tr = celula.closest('tr')
  if (!tr) throw new Error(`Linha de ${nome} não encontrada`)
  return within(tr)
}

async function abrirAcao(usuario: ReturnType<typeof userEvent.setup>, nome: string, acao: string) {
  await usuario.click(screen.getByRole('button', { name: `Ações para ${nome}` }))
  await usuario.click(screen.getByRole('menuitem', { name: acao }))
}

describe('Gestão de usuários', () => {
  test('Deve listar os usuários com a permissão por extenso e sem ações para o ADMIN e a própria conta', async () => {
    servidorUsuarios()
    await abrirUsuarios()
    expect(linha('Bruno Lima').getByText('Membro')).toBeInTheDocument()
    expect(linha('Administrador Geral').getByText('Administrador')).toBeInTheDocument()
    expect(linha('Administrador Geral').getByText('Protegido')).toBeInTheDocument()
    expect(linha('Ana Souza').getByText('Você')).toBeInTheDocument()
    expect(linha('Ana Souza').getByText('Sua conta')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Ações para / })).toHaveLength(1)
  })

  test('Deve carregar a próxima página usando o cursor recebido', async () => {
    const requisicoes = servidorUsuarios([admin, ana, bruno], 2)
    const usuario = await abrirUsuarios()
    expect(screen.queryByText('Bruno Lima')).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByText('Bruno Lima')).toBeInTheDocument()
    expect(screen.getByText('Administrador Geral')).toBeInTheDocument()
    expect(requisicoes.map((r) => r.url)).toEqual(['/api/usuarios?limite=20', '/api/usuarios?limite=20&cursor=2'])
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument()
  })

  test('Deve oferecer só SUPERVISOR e MEMBRO no cadastro, com MEMBRO já escolhido', async () => {
    servidorUsuarios()
    const usuario = await abrirUsuarios()
    await usuario.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const permissao = within(screen.getByRole('dialog')).getByLabelText('Permissão')
    expect(within(permissao).getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['Supervisor', 'Membro'])
    expect(permissao).toHaveValue('MEMBRO')
  })

  test('Deve cadastrar o usuário e mostrá-lo na lista', async () => {
    const requisicoes = servidorUsuarios()
    const usuario = await abrirUsuarios()
    await usuario.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const modal = within(screen.getByRole('dialog'))
    await usuario.type(modal.getByLabelText('Nome completo'), 'Carla Mendes')
    await usuario.type(modal.getByLabelText('E-mail'), 'carla@exemplo.com')
    await usuario.type(modal.getByLabelText('Senha inicial'), 'inicial1')
    await usuario.selectOptions(modal.getByLabelText('Permissão'), 'SUPERVISOR')
    await usuario.click(modal.getByRole('button', { name: 'Cadastrar' }))
    expect(await screen.findByText('Carla Mendes')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(requisicoes.find((r) => r.metodo === 'POST')?.corpo).toEqual({ nomeCompleto: 'Carla Mendes', email: 'carla@exemplo.com', senha: 'inicial1', permissao: 'SUPERVISOR' })
    expect(screen.getByText('Usuário cadastrado: Carla Mendes.')).toBeInTheDocument()
  })

  test('Deve validar o cadastro com as regras do domínio sem chamar a API', async () => {
    const requisicoes = servidorUsuarios()
    const usuario = await abrirUsuarios()
    await usuario.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const modal = within(screen.getByRole('dialog'))
    await usuario.type(modal.getByLabelText('Nome completo'), 'Carla')
    await usuario.type(modal.getByLabelText('E-mail'), 'carla.exemplo.com')
    await usuario.type(modal.getByLabelText('Senha inicial'), '123')
    await usuario.click(modal.getByRole('button', { name: 'Cadastrar' }))
    expect(await modal.findByText('O nome deve conter sobrenome.')).toBeInTheDocument()
    expect(modal.getByText('O e-mail não é válido.')).toBeInTheDocument()
    expect(modal.getByText('A senha deve ter pelo menos 6 caracteres.')).toBeInTheDocument()
    expect(requisicoes.some((r) => r.metodo === 'POST')).toBe(false)
  })

  test('Deve mostrar no campo de e-mail quando ele já está cadastrado', async () => {
    servidorUsuarios()
    servidorApi.use(http.post('/api/usuarios', () => erroApi(409, 'EMAIL_JA_CADASTRADO', 'O e-mail já está cadastrado')))
    const usuario = await abrirUsuarios()
    await usuario.click(screen.getByRole('button', { name: 'Novo usuário' }))
    const modal = within(screen.getByRole('dialog'))
    await usuario.type(modal.getByLabelText('Nome completo'), 'Bruno Lima')
    await usuario.type(modal.getByLabelText('E-mail'), 'bruno@exemplo.com')
    await usuario.type(modal.getByLabelText('Senha inicial'), 'inicial1')
    await usuario.click(modal.getByRole('button', { name: 'Cadastrar' }))
    expect(await modal.findByText('O e-mail já está cadastrado.')).toBeInTheDocument()
    expect(modal.getByLabelText('E-mail')).toHaveFocus()
  })

  test('Deve atualizar a lista após alterar a permissão', async () => {
    const requisicoes = servidorUsuarios()
    const usuario = await abrirUsuarios()
    await abrirAcao(usuario, 'Bruno Lima', 'Alterar permissão')
    const modal = within(screen.getByRole('dialog', { name: 'Alterar permissão' }))
    const salvar = modal.getByRole('button', { name: 'Salvar' })
    expect(salvar).toBeDisabled()
    await usuario.selectOptions(modal.getByLabelText('Permissão'), 'SUPERVISOR')
    await usuario.click(salvar)
    await waitFor(() => expect(linha('Bruno Lima').getByText('Supervisor')).toBeInTheDocument())
    expect(requisicoes.find((r) => r.metodo === 'PATCH')).toEqual({ metodo: 'PATCH', url: '/usuarios/id-bruno/permissao', corpo: { novaPermissao: 'SUPERVISOR' } })
  })

  test('Deve mostrar no modal o erro da API e recarregar a lista quando o usuário já foi desativado', async () => {
    const requisicoes = servidorUsuarios()
    servidorApi.use(http.patch('/api/usuarios/:id/permissao', () => erroApi(422, 'USUARIO_DESATIVADO', 'O usuário está desativado')))
    const usuario = await abrirUsuarios()
    await abrirAcao(usuario, 'Bruno Lima', 'Alterar permissão')
    const modal = within(screen.getByRole('dialog', { name: 'Alterar permissão' }))
    await usuario.selectOptions(modal.getByLabelText('Permissão'), 'SUPERVISOR')
    await usuario.click(modal.getByRole('button', { name: 'Salvar' }))
    expect(await modal.findByRole('alert')).toHaveTextContent('O usuário está desativado.')
    await waitFor(() => expect(requisicoes.filter((r) => r.metodo === 'GET')).toHaveLength(2))
  })

  test('Deve pedir confirmação antes de desativar', async () => {
    const requisicoes = servidorUsuarios()
    const usuario = await abrirUsuarios()
    await abrirAcao(usuario, 'Bruno Lima', 'Desativar')
    const confirmacao = screen.getByRole('dialog', { name: 'Desativar usuário' })
    expect(confirmacao).toHaveTextContent('Bruno Lima não vai mais conseguir entrar')
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Cancelar' }))
    expect(requisicoes.some((r) => r.metodo === 'DELETE')).toBe(false)

    await abrirAcao(usuario, 'Bruno Lima', 'Desativar')
    await usuario.click(within(screen.getByRole('dialog', { name: 'Desativar usuário' })).getByRole('button', { name: 'Desativar' }))
    await waitFor(() => expect(screen.queryByText('Bruno Lima')).not.toBeInTheDocument())
    expect(requisicoes.filter((r) => r.metodo === 'DELETE')).toEqual([{ metodo: 'DELETE', url: '/usuarios/id-bruno' }])
    expect(screen.getByText('Usuário desativado: Bruno Lima.')).toBeInTheDocument()
  })

  test('Deve oferecer nova tentativa quando a lista não carrega', async () => {
    servidorUsuarios()
    servidorApi.use(http.get('/api/usuarios', () => HttpResponse.error(), { once: true }))
    renderizarComProvedores(<Rotas />, { rota: '/usuarios' })
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor.')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Bruno Lima')).toBeInTheDocument()
  })

  test('Deve permitir gerenciar só quem não é ADMIN nem a própria conta', () => {
    expect(podeGerenciar(bruno, ana.id)).toBe(true)
    expect(podeGerenciar(admin, ana.id)).toBe(false)
    expect(podeGerenciar(ana, ana.id)).toBe(false)
  })
})
