import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { Botao } from '@/compartilhados/componentes'

describe('Botão', () => {
  test('Deve desabilitar e anunciar o botão enquanto carrega', async () => {
    const aoClicar = vi.fn()
    render(<Botao carregando onClick={aoClicar}>Salvar</Botao>)
    const botao = screen.getByRole('button', { name: 'Salvar' })
    expect(botao).toBeDisabled()
    expect(botao).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(botao)
    expect(aoClicar).not.toHaveBeenCalled()
  })

  test('Deve usar o tipo button por padrão para não enviar formulários sem querer', async () => {
    const aoEnviar = vi.fn((evento: SubmitEvent) => evento.preventDefault())
    render(<form onSubmit={(e) => aoEnviar(e.nativeEvent as SubmitEvent)}><Botao>Mostrar detalhes</Botao><Botao type="submit">Enviar</Botao></form>)
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar detalhes' }))
    expect(aoEnviar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(aoEnviar).toHaveBeenCalledTimes(1)
  })
})
