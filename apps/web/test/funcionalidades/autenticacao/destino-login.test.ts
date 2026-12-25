import { describe, expect, test } from 'vitest'
import { destinoAposLogin } from '@/funcionalidades/autenticacao/destino-login'

describe('Destino após o login', () => {
  test('Deve voltar à página pedida com a consulta e a âncora', () => {
    expect(destinoAposLogin({ de: { pathname: '/usuarios', search: '?pagina=2', hash: '#lista' } })).toBe('/usuarios?pagina=2#lista')
  })

  test('Deve ir ao início sem página pedida ou com destino que não é interno', () => {
    expect(destinoAposLogin(null)).toBe('/')
    expect(destinoAposLogin({})).toBe('/')
    expect(destinoAposLogin({ de: { pathname: '//site-externo.com', search: '', hash: '' } })).toBe('/')
    expect(destinoAposLogin({ de: { pathname: 'https://site-externo.com', search: '', hash: '' } })).toBe('/')
    expect(destinoAposLogin({ de: { pathname: '/login', search: '', hash: '' } })).toBe('/')
  })
})
