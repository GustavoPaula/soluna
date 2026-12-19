import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { MenuSuspenso } from '@/compartilhados/componentes'

function renderizarMenu() {
  const perfil = vi.fn()
  const sair = vi.fn()
  render(<>
    <MenuSuspenso gatilho="Ana" itens={[{ rotulo: 'Meu perfil', aoSelecionar: perfil }, { rotulo: 'Sair', aoSelecionar: sair, perigoso: true }]} />
    <p>Fora do menu</p>
  </>)
  return { perfil, sair, gatilho: screen.getByRole('button', { name: 'Ana' }) }
}

describe('Menu suspenso', () => {
  test('Deve abrir com foco no primeiro item e navegar com as setas', async () => {
    const { gatilho } = renderizarMenu()
    await userEvent.click(gatilho)
    expect(gatilho).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menuitem', { name: 'Meu perfil' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Sair' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Meu perfil' })).toHaveFocus()
  })

  test('Deve fechar com Esc e devolver o foco ao botão', async () => {
    const { gatilho } = renderizarMenu()
    await userEvent.click(gatilho)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(gatilho).toHaveFocus()
  })

  test('Deve fechar ao clicar fora do menu', async () => {
    const { gatilho } = renderizarMenu()
    await userEvent.click(gatilho)
    await userEvent.click(screen.getByText('Fora do menu'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  test('Deve executar a ação do item escolhido e fechar o menu', async () => {
    const { gatilho, sair, perfil } = renderizarMenu()
    await userEvent.click(gatilho)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sair' }))
    expect(sair).toHaveBeenCalledTimes(1)
    expect(perfil).not.toHaveBeenCalled()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
