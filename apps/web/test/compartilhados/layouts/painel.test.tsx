import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { Rotas } from '@/app/rotas'
import { iniciais } from '@/compartilhados/layouts/painel/painel.logica'
import { itensNavegacao, itensVisiveis } from '@/compartilhados/layouts/painel/itens-navegacao'
import { renderizarComProvedores } from '@/test/suporte/provedores-teste'
import { perfilAna, respostas } from '@/test/suporte/respostas-api'
import { servidorApi } from '@/test/suporte/servidor-api'

describe('Layout do painel', () => {
  test('Deve formar as iniciais com o primeiro e o último nome', () => {
    expect(iniciais('Ana Maria Souza')).toBe('AS')
    expect(iniciais('  bruno   lima ')).toBe('BL')
    expect(iniciais('Carla')).toBe('C')
  })

  test('Deve filtrar os itens do menu exclusivos de administradores', () => {
    expect(itensVisiveis(itensNavegacao, true).map((item) => item.rotulo)).toEqual(['Início', 'Usuários'])
    expect(itensVisiveis(itensNavegacao, false).map((item) => item.rotulo)).toEqual(['Início'])
  })

  test('Deve abrir a barra lateral pelo botão do menu e fechá-la com Esc', async () => {
    servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfilAna, 'token'))
    renderizarComProvedores(<Rotas />, { rota: '/perfil' })
    const usuario = userEvent.setup()
    const abrir = await screen.findByRole('button', { name: 'Abrir menu' })
    expect(abrir).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(abrir)
    expect(abrir).toHaveAttribute('aria-expanded', 'true')
    await usuario.keyboard('{Escape}')
    expect(abrir).toHaveAttribute('aria-expanded', 'false')
  })

  test('Deve marcar no menu a página aberta', async () => {
    servidorApi.use(respostas.renovacaoAceita('token'), respostas.perfil(perfilAna, 'token'))
    renderizarComProvedores(<Rotas />, { rota: '/usuarios' })
    expect(await screen.findByRole('link', { name: 'Usuários' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current')
  })
})
