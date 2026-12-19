import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Alerta } from '@/compartilhados/componentes'

describe('Alerta', () => {
  test('Deve interromper o leitor de tela só para erros e avisos', () => {
    render(<>
      <Alerta tipo="perigo">Falhou.</Alerta>
      <Alerta tipo="alerta">Atenção.</Alerta>
      <Alerta tipo="sucesso">Salvo.</Alerta>
      <Alerta tipo="informacao">Dica.</Alerta>
    </>)
    expect(screen.getAllByRole('alert').map((alerta) => alerta.textContent)).toEqual(['Falhou.', 'Atenção.'])
    expect(screen.getAllByRole('status').map((alerta) => alerta.textContent)).toEqual(['Salvo.', 'Dica.'])
  })
})
