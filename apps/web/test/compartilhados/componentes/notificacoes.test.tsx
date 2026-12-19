import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { Botao, ProvedorNotificacoes, useNotificar } from '@/compartilhados/componentes'

function Salvar() {
  const notificar = useNotificar()
  return <Botao onClick={() => notificar({ mensagem: 'Usuário cadastrado.' })}>Salvar</Botao>
}

afterEach(() => vi.useRealTimers())

describe('Notificações', () => {
  test('Deve mostrar a notificação na região anunciada e removê-la depois do tempo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<ProvedorNotificacoes duracaoMs={3000}><Salvar /></ProvedorNotificacoes>)
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }))
    const regiao = screen.getByRole('region', { name: 'Notificações' })
    expect(regiao).toHaveAttribute('aria-live', 'polite')
    expect(within(regiao).getByText('Usuário cadastrado.')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(3000))
    expect(within(regiao).queryByText('Usuário cadastrado.')).not.toBeInTheDocument()
  })

  test('Deve fechar a notificação ao clicar em fechar', async () => {
    render(<ProvedorNotificacoes><Salvar /></ProvedorNotificacoes>)
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fechar notificação' }))
    expect(screen.queryByText('Usuário cadastrado.')).not.toBeInTheDocument()
  })

  test('Deve exigir o provedor para notificar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Salvar />)).toThrow('useNotificar precisa estar dentro de ProvedorNotificacoes.')
  })
})
