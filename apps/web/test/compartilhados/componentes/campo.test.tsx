import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, test } from 'vitest'
import { Campo, CampoSenha, Selecao } from '@/compartilhados/componentes'

describe('Campos de formulário', () => {
  test('Deve associar a mensagem de erro ao campo', () => {
    render(<Campo rotulo="E-mail" erro="Informe um e-mail válido." />)
    const campo = screen.getByLabelText('E-mail')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveAccessibleDescription('Informe um e-mail válido.')
  })

  test('Deve associar o texto de ajuda junto do erro', () => {
    render(<Campo rotulo="Nome completo" ajuda="Como aparece para outras pessoas." erro="Informe o nome." />)
    expect(screen.getByLabelText('Nome completo')).toHaveAccessibleDescription('Informe o nome. Como aparece para outras pessoas.')
  })

  test('Deve repassar a referência ao input para bibliotecas de formulário', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Campo rotulo="E-mail" ref={ref} />)
    expect(ref.current).toBe(screen.getByLabelText('E-mail'))
  })

  test('Deve mostrar e ocultar a senha digitada', async () => {
    render(<CampoSenha rotulo="Senha" />)
    const campo = screen.getByLabelText('Senha')
    expect(campo).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(campo).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(campo).toHaveAttribute('type', 'password')
  })

  test('Deve listar as opções da seleção com o rótulo associado', async () => {
    render(<Selecao rotulo="Permissão" textoVazio="Selecione" defaultValue="" opcoes={[{ valor: 'ADMIN', rotulo: 'Administrador' }, { valor: 'MEMBRO', rotulo: 'Membro' }]} />)
    const selecao = screen.getByLabelText('Permissão')
    expect(screen.getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['Selecione', 'Administrador', 'Membro'])
    await userEvent.selectOptions(selecao, 'MEMBRO')
    expect(selecao).toHaveValue('MEMBRO')
  })
})
