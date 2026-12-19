import { describe, expect, test } from 'vitest'
import { combinarClasses, tv } from '@/compartilhados/estilos/variantes'

describe('Variantes de estilo', () => {
  test('Deve manter tamanho de título e cor do texto juntos', () => {
    expect(combinarClasses('text-titulo-md text-texto')).toBe('text-titulo-md text-texto')
  })

  test('Deve deixar a última classe vencer entre cores do tema', () => {
    expect(combinarClasses('bg-destaque text-sobre-destaque', 'bg-perigo')).toBe('text-sobre-destaque bg-perigo')
  })

  test('Deve manter a sombra do tema junto da cor de fundo', () => {
    const estilos = tv({ base: 'shadow-padrao bg-superficie', variants: { elevado: { true: 'shadow-cartao' } } })
    expect(estilos({ elevado: true })).toBe('bg-superficie shadow-cartao')
  })
})
