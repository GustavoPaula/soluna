import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Botao, Confirmacao, Modal } from '@/compartilhados/componentes'

function ModalDeTeste() {
  const [aberto, setAberto] = useState(false)
  return <>
    <Botao onClick={() => setAberto(true)}>Abrir</Botao>
    <Modal aberto={aberto} aoFechar={() => setAberto(false)} titulo="Editar usuário" rodape={<Botao>Salvar</Botao>}>
      <input aria-label="Nome" />
    </Modal>
  </>
}

describe('Modal', () => {
  test('Deve fechar com Esc e devolver o foco a quem abriu', async () => {
    render(<ModalDeTeste />)
    const abrir = screen.getByRole('button', { name: 'Abrir' })
    await userEvent.click(abrir)
    expect(screen.getByRole('dialog', { name: 'Editar usuário' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(abrir).toHaveFocus()
  })

  test('Deve manter o foco dentro do modal ao navegar com Tab', async () => {
    render(<ModalDeTeste />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const fechar = screen.getByRole('button', { name: 'Fechar' })
    const salvar = screen.getByRole('button', { name: 'Salvar' })
    expect(fechar).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByLabelText('Nome')).toHaveFocus()
    await userEvent.tab()
    expect(salvar).toHaveFocus()
    await userEvent.tab()
    expect(fechar).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(salvar).toHaveFocus()
  })

  test('Deve fechar ao clicar no fundo, mas não dentro do painel', async () => {
    render(<ModalDeTeste />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const painel = screen.getByRole('dialog')
    await userEvent.click(painel)
    expect(painel).toBeInTheDocument()
    await userEvent.click(painel.parentElement!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Confirmação', () => {
  test('Deve começar com o foco em Cancelar e só confirmar pelo botão de confirmação', async () => {
    const aoConfirmar = vi.fn()
    const aoCancelar = vi.fn()
    render(<Confirmacao aberto titulo="Desativar usuário" mensagem="A pessoa perde o acesso." textoConfirmar="Desativar" perigosa aoConfirmar={aoConfirmar} aoCancelar={aoCancelar} />)
    expect(screen.getByRole('dialog', { name: 'Desativar usuário' })).toHaveAccessibleDescription('A pessoa perde o acesso.')
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(aoCancelar).toHaveBeenCalledTimes(1)
    expect(aoConfirmar).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Desativar' }))
    expect(aoConfirmar).toHaveBeenCalledTimes(1)
  })

  test('Deve impedir o cancelamento enquanto a ação confirmada roda', async () => {
    const aoCancelar = vi.fn()
    render(<Confirmacao aberto confirmando titulo="Desativar usuário" mensagem="A pessoa perde o acesso." aoConfirmar={vi.fn()} aoCancelar={aoCancelar} />)
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
    await userEvent.keyboard('{Escape}')
    expect(aoCancelar).not.toHaveBeenCalled()
  })
})
