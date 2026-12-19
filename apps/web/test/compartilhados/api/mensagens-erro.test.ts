import { describe, expect, test } from 'vitest'
import { ErroApi, SEM_CONEXAO } from '@/compartilhados/api/erro-api'
import { mensagemDeErro } from '@/compartilhados/api/mensagens-erro'

describe('Mensagens de erro', () => {
  test('Deve traduzir os códigos que têm texto próprio na interface', () => {
    expect(mensagemDeErro(new ErroApi(401, 'CREDENCIAIS_INVALIDAS', 'Credenciais inválidas'))).toBe('E-mail ou senha inválidos.')
    expect(mensagemDeErro(new ErroApi(403, 'ACESSO_NEGADO', 'Somente administradores'))).toBe('Você não tem permissão para fazer isso.')
    expect(mensagemDeErro(new ErroApi(0, SEM_CONEXAO, ''))).toBe('Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.')
  })

  test('Deve usar a mensagem do domínio, com ponto final, nos demais códigos', () => {
    expect(mensagemDeErro(new ErroApi(400, 'NOME_SEM_SOBRENOME', 'O nome deve conter sobrenome'))).toBe('O nome deve conter sobrenome.')
    expect(mensagemDeErro(new ErroApi(409, 'EMAIL_JA_CADASTRADO', 'O e-mail já está cadastrado.'))).toBe('O e-mail já está cadastrado.')
  })

  test('Deve esconder detalhes técnicos atrás de uma mensagem genérica', () => {
    const generica = 'Não foi possível concluir a operação. Tente novamente.'
    expect(mensagemDeErro(new ErroApi(400, 'SENHA_HASH_INVALIDA', 'O hash da senha não é válido'))).toBe(generica)
    expect(mensagemDeErro(new TypeError('x is undefined'))).toBe(generica)
  })

  test('Deve dizer quanto tempo esperar depois de muitas tentativas', () => {
    expect(mensagemDeErro(new ErroApi(429, 'MUITAS_TENTATIVAS', '', 30))).toBe('Muitas tentativas. Tente novamente em 30 segundos.')
    expect(mensagemDeErro(new ErroApi(429, 'MUITAS_TENTATIVAS', '', 90))).toBe('Muitas tentativas. Tente novamente em 2 minutos.')
    expect(mensagemDeErro(new ErroApi(429, 'MUITAS_TENTATIVAS', ''))).toBe('Muitas tentativas. Aguarde um pouco e tente novamente.')
  })
})
