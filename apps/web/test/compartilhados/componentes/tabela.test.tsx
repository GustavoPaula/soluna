import { render, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Tabela, type ColunaTabela } from '@/compartilhados/componentes'

type Pessoa = { id: string; nome: string; email: string }
const colunas: ColunaTabela<Pessoa>[] = [
  { chave: 'nome', titulo: 'Nome', celula: (pessoa) => pessoa.nome },
  { chave: 'email', titulo: 'E-mail', celula: (pessoa) => pessoa.email },
]

describe('Tabela', () => {
  test('Deve mostrar uma linha por item com as células de cada coluna', () => {
    render(<Tabela legenda="Usuários" colunas={colunas} chaveLinha={(p) => p.id} linhas={[{ id: '1', nome: 'Ana', email: 'ana@exemplo.com' }, { id: '2', nome: 'Bruno', email: 'bruno@exemplo.com' }]} />)
    const tabela = screen.getByRole('table', { name: 'Usuários' })
    const linhas = within(tabela).getAllByRole('row').slice(1)
    expect(linhas.map((linha) => within(linha).getAllByRole('cell').map((celula) => celula.textContent))).toEqual([['Ana', 'ana@exemplo.com'], ['Bruno', 'bruno@exemplo.com']])
  })

  test('Deve mostrar a mensagem de vazio quando não há linhas', () => {
    render(<Tabela legenda="Usuários" colunas={colunas} chaveLinha={(p) => p.id} linhas={[]} textoVazio="Nenhum usuário cadastrado." />)
    expect(screen.getByRole('cell')).toHaveTextContent('Nenhum usuário cadastrado.')
  })
})
