import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, test } from 'vitest'
import { Rotas } from '@/app/rotas'
import type { PerfilUsuario } from '@/funcionalidades/perfil/perfil.api'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { erroApi, perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

/** Servidor com um perfil que muda de verdade quando as rotas de alteração respondem 204. */
function servidorComPerfil(inicial: PerfilUsuario = perfilAna) {
  const perfil = { ...inicial }
  const chamadas: { rota: string; corpo: unknown }[] = []
  servidorApi.use(
    respostas.renovacaoAceita('token'),
    http.get('/api/usuarios/perfil', () => HttpResponse.json(perfil)),
    http.patch('/api/usuarios/perfil/nome', async ({ request }) => {
      const corpo = (await request.json()) as { novoNomeCompleto: string }
      chamadas.push({ rota: 'nome', corpo })
      perfil.nomeCompleto = corpo.novoNomeCompleto
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('/api/usuarios/perfil/email', async ({ request }) => {
      const corpo = (await request.json()) as { novoEmail: string }
      chamadas.push({ rota: 'email', corpo })
      perfil.email = corpo.novoEmail.toLowerCase()
      return new HttpResponse(null, { status: 204 })
    }),
    http.patch('/api/usuarios/perfil/senha', async ({ request }) => {
      chamadas.push({ rota: 'senha', corpo: await request.json() })
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return chamadas
}

async function abrirPerfil() {
  renderizarComProvedores(<Rotas />, { rota: '/perfil' })
  await screen.findByRole('heading', { name: 'Meu perfil' })
  return userEvent.setup()
}

/** Cartão (section) pelo título, para separar campos com o mesmo rótulo ("Senha atual"). */
function cartao(titulo: string) {
  const secao = screen.getByRole('heading', { name: titulo }).closest('section')
  if (!secao) throw new Error(`Cartão "${titulo}" não encontrado`)
  return within(secao)
}

describe('Meu perfil', () => {
  test('Deve mostrar os dados da conta com a permissão por extenso', async () => {
    servidorComPerfil()
    await abrirPerfil()
    const dados = cartao('Dados da conta')
    expect(dados.getByText('Ana Souza')).toBeInTheDocument()
    expect(dados.getByText('ana@exemplo.com')).toBeInTheDocument()
    expect(dados.getByText('Administrador')).toBeInTheDocument()
  })

  test('Deve atualizar o nome exibido no cabeçalho após alterar', async () => {
    const chamadas = servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar nome')
    const campo = formulario.getByLabelText('Nome completo')
    await usuario.clear(campo)
    await usuario.type(campo, '  Ana Maria Souza ')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar nome' }))
    expect(await screen.findByRole('button', { name: 'Ana Maria Souza' })).toBeInTheDocument()
    expect(chamadas).toEqual([{ rota: 'nome', corpo: { novoNomeCompleto: 'Ana Maria Souza' } }])
    expect(await screen.findByText('Nome alterado.')).toBeInTheDocument()
  })

  test('Deve deixar salvar o nome só depois de alterá-lo', async () => {
    servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar nome')
    const salvar = formulario.getByRole('button', { name: 'Salvar nome' })
    expect(salvar).toBeDisabled()
    await usuario.type(formulario.getByLabelText('Nome completo'), ' Lima')
    expect(salvar).toBeEnabled()
  })

  test('Deve recusar nome sem sobrenome com a mensagem do domínio, sem chamar a API', async () => {
    const chamadas = servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar nome')
    const campo = formulario.getByLabelText('Nome completo')
    await usuario.clear(campo)
    await usuario.type(campo, 'Ana')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar nome' }))
    expect(await formulario.findByText('O nome deve conter sobrenome.')).toBeInTheDocument()
    expect(chamadas).toEqual([])
  })

  test('Deve alterar o e-mail, atualizar os dados exibidos e limpar o formulário', async () => {
    servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar e-mail')
    await usuario.type(formulario.getByLabelText('Novo e-mail'), 'Ana.Souza@Exemplo.com')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar e-mail' }))
    expect(await cartao('Dados da conta').findByText('ana.souza@exemplo.com')).toBeInTheDocument()
    expect(formulario.getByLabelText('Novo e-mail')).toHaveValue('')
    expect(formulario.getByLabelText('Senha atual')).toHaveValue('')
  })

  test('Deve mostrar o erro no campo de senha atual quando a API responde SENHA_ATUAL_INCORRETA', async () => {
    servidorComPerfil()
    servidorApi.use(http.patch('/api/usuarios/perfil/email', () => erroApi(403, 'SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta')))
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar e-mail')
    await usuario.type(formulario.getByLabelText('Novo e-mail'), 'novo@exemplo.com')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'errada')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar e-mail' }))
    const senhaAtual = formulario.getByLabelText('Senha atual')
    expect(await formulario.findByText('A senha atual está incorreta.')).toBeInTheDocument()
    expect(senhaAtual).toHaveAttribute('aria-invalid', 'true')
    expect(senhaAtual).toHaveFocus()
  })

  test('Deve mostrar no campo de e-mail quando ele já está cadastrado', async () => {
    servidorComPerfil()
    servidorApi.use(http.patch('/api/usuarios/perfil/email', () => erroApi(409, 'EMAIL_JA_CADASTRADO', 'O e-mail já está cadastrado')))
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar e-mail')
    await usuario.type(formulario.getByLabelText('Novo e-mail'), 'bruno@exemplo.com')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar e-mail' }))
    expect(await formulario.findByText('O e-mail já está cadastrado.')).toBeInTheDocument()
    expect(formulario.getByLabelText('Novo e-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  test('Deve recusar novo e-mail igual ao atual ou fora do formato', async () => {
    const chamadas = servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar e-mail')
    const campo = formulario.getByLabelText('Novo e-mail')
    await usuario.type(campo, 'ANA@exemplo.com')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar e-mail' }))
    expect(await formulario.findByText('O novo e-mail é igual ao atual.')).toBeInTheDocument()
    await usuario.clear(campo)
    await usuario.type(campo, 'ana.exemplo.com')
    expect(await formulario.findByText('O e-mail não é válido.')).toBeInTheDocument()
    expect(chamadas).toEqual([])
  })

  test('Deve exigir que a confirmação seja igual à nova senha', async () => {
    const chamadas = servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar senha')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.type(formulario.getByLabelText('Nova senha'), 'novaSenha1')
    await usuario.type(formulario.getByLabelText('Confirme a nova senha'), 'novaSenha2')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar senha' }))
    expect(await formulario.findByText('A confirmação é diferente da nova senha.')).toBeInTheDocument()
    expect(chamadas).toEqual([])
  })

  test('Deve aplicar as regras do domínio à nova senha e recusar a mesma senha atual', async () => {
    servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar senha')
    const nova = formulario.getByLabelText('Nova senha')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.type(nova, '123')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar senha' }))
    expect(await formulario.findByText('A senha deve ter pelo menos 6 caracteres.')).toBeInTheDocument()
    await usuario.clear(nova)
    await usuario.type(nova, 'segredo')
    expect(await formulario.findByText('A nova senha deve ser diferente da atual.')).toBeInTheDocument()
  })

  test('Deve alterar a senha, limpar o formulário e avisar que as outras sessões foram encerradas', async () => {
    const chamadas = servidorComPerfil()
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar senha')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.type(formulario.getByLabelText('Nova senha'), 'novaSenha1')
    await usuario.type(formulario.getByLabelText('Confirme a nova senha'), 'novaSenha1')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar senha' }))
    expect(await screen.findByText('Senha alterada. As outras sessões foram encerradas.')).toBeInTheDocument()
    expect(chamadas).toEqual([{ rota: 'senha', corpo: { senhaAtual: 'segredo', novaSenha: 'novaSenha1' } }])
    expect(formulario.getByLabelText('Nova senha')).toHaveValue('')
  })

  test('Deve mostrar erro geral quando a falha não é de um campo', async () => {
    servidorComPerfil()
    servidorApi.use(http.patch('/api/usuarios/perfil/senha', () => HttpResponse.error()))
    const usuario = await abrirPerfil()
    const formulario = cartao('Alterar senha')
    await usuario.type(formulario.getByLabelText('Senha atual'), 'segredo')
    await usuario.type(formulario.getByLabelText('Nova senha'), 'novaSenha1')
    await usuario.type(formulario.getByLabelText('Confirme a nova senha'), 'novaSenha1')
    await usuario.click(formulario.getByRole('button', { name: 'Salvar senha' }))
    expect(await formulario.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor.')
  })
})
