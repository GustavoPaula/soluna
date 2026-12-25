import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { Rotas } from '@/app/rotas'
import type { PerfilUsuario } from '@/funcionalidades/perfil/perfil.api'
import { dataPorExtenso, primeiroNome, saudacao } from '@/funcionalidades/inicio/inicio.logica'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

const perfilMembro: PerfilUsuario = { ...perfilAna, nomeCompleto: 'Bruno Lima', email: 'bruno@exemplo.com', permissao: 'MEMBRO' }

async function abrirInicio(perfil: PerfilUsuario = perfilAna) {
  servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfil, 'token'))
  renderizarComProvedores(<Rotas />, { rota: '/' })
  await screen.findByRole('heading', { name: 'Boas-vindas ao Soluna' })
}

/** Títulos dos atalhos, na ordem exibida. */
function titulosDosAtalhos() {
  return within(screen.getByRole('list', { name: 'Atalhos' }))
    .getAllByRole('link')
    .map((link) => link.querySelector('span > span')?.textContent)
}

describe('Página inicial', () => {
  test('Deve saudar conforme a hora do dia', () => {
    expect(saudacao(5)).toBe('Bom dia')
    expect(saudacao(11)).toBe('Bom dia')
    expect(saudacao(12)).toBe('Boa tarde')
    expect(saudacao(17)).toBe('Boa tarde')
    expect(saudacao(18)).toBe('Boa noite')
    expect(saudacao(0)).toBe('Boa noite')
    expect(saudacao(4)).toBe('Boa noite')
  })

  test('Deve usar o primeiro nome e a data por extenso com inicial maiúscula', () => {
    expect(primeiroNome('  Ana Maria Souza ')).toBe('Ana')
    expect(dataPorExtenso(new Date(2026, 11, 25, 10))).toBe('Sexta-feira, 25 de dezembro de 2026')
  })

  test('Deve saudar pelo primeiro nome e mostrar o e-mail e a permissão da conta', async () => {
    await abrirInicio()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^(Bom dia|Boa tarde|Boa noite), Ana$/)
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument()
    expect(screen.getByText('Administrador')).toBeInTheDocument()
    expect(document.title).toBe('Início | Soluna')
  })

  test('Deve mostrar o atalho de usuários só para administradores', async () => {
    await abrirInicio(perfilAna)
    expect(titulosDosAtalhos()).toEqual(['Meu perfil', 'Usuários'])
  })

  test('Deve esconder o atalho de usuários de quem é MEMBRO e levar ao perfil pelo atalho', async () => {
    await abrirInicio(perfilMembro)
    expect(titulosDosAtalhos()).toEqual(['Meu perfil'])
    await userEvent.setup().click(screen.getByRole('link', { name: /Altere seu nome, e-mail e senha/ }))
    expect(await screen.findByRole('heading', { name: 'Meu perfil' })).toBeInTheDocument()
  })
})
