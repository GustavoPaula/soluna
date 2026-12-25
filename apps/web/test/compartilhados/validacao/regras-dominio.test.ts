import { describe, expect, test } from 'vitest'
import { validarEmail, validarNomeCompleto, validarSenha } from '@/compartilhados/validacao/regras-dominio'

describe('Regras do domínio na web', () => {
  test('Deve aceitar nome completo válido e recusar com a mensagem do domínio', () => {
    expect(validarNomeCompleto('Ana Maria Souza')).toBe(true)
    expect(validarNomeCompleto('Ana')).toBe('O nome deve conter sobrenome.')
    expect(validarNomeCompleto('Ana  Souza')).toBe('O nome não pode conter espaços consecutivos.')
  })

  test('Deve aceitar e-mail válido e recusar com a mensagem do domínio', () => {
    expect(validarEmail('ana@exemplo.com')).toBe(true)
    expect(validarEmail('ana.exemplo.com')).toBe('O e-mail não é válido.')
  })

  test('Deve aplicar as regras de senha, inclusive o limite de 72 bytes', () => {
    expect(validarSenha('segredo1')).toBe(true)
    expect(validarSenha('12345')).toBe('A senha deve ter pelo menos 6 caracteres.')
    expect(validarSenha('com espaco')).toBe('A senha não pode conter espaços.')
    // 25 caracteres de 3 bytes: dentro do limite de 50 caracteres, acima de 72 bytes.
    expect(validarSenha('€'.repeat(25))).toBe('A senha não pode exceder 72 bytes.')
  })
})
