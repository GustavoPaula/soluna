import { describe, expect, test } from 'vitest'
import { Email } from '@/compartilhados/email.ov'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'

describe('Email', () => {
    test('Deve criar um email válido', () => {
        const email = Email.criar('fulano@zmail.com')
        expect(email.valor).toBe('fulano@zmail.com')
    })

    test('Deve retornar a parte local do email', () => {
        const email = Email.criar('nome.sobrenome+loja@sub.exemplo.com.br')
        expect(email.parteLocal()).toBe('nome.sobrenome+loja')
    })

    test('Deve retornar o domínio do email', () => {
        const email = Email.criar('nome.sobrenome+loja@sub.exemplo.com.br')
        expect(email.dominio()).toBe('sub.exemplo.com.br')
    })

    test('Deve comparar emails pelo valor', () => {
        expect(Email.criar('fulano@zmail.com').igual(Email.criar('fulano@zmail.com'))).toBe(true)
    })

    test('Deve converter o email para minúsculas e remover espaços das pontas', () => {
        expect(Email.criar('  Fulano.Silva@ZMail.COM  ').valor).toBe('fulano.silva@zmail.com')
        expect(Email.criar('fulano@zmail.com\n').valor).toBe('fulano@zmail.com')
    })

    test('Deve considerar iguais emails que diferem apenas em maiúsculas', () => {
        expect(Email.criar('Fulano@ZMail.com').igual(Email.criar('fulano@zmail.com'))).toBe(true)
    })

    test('Deve rejeitar um email vazio', () => {
        expect(() => Email.criar('')).toThrow(ErroValidacao)
        expect(() => Email.criar('')).toThrow('O e-mail não pode ser vazio')
        expect(() => Email.criar('')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_VAZIO }))
        expect(() => Email.criar('   ')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_VAZIO }))
    })

    test('Deve rejeitar um email com formato inválido', () => {
        expect(() => Email.criar('usuario@@exemplo.com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
        expect(() => Email.criar('usuario@exemplo')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
        expect(() => Email.criar('usuario@-exemplo.com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
        expect(() => Email.criar('usuario@exemplo..com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
        expect(() => Email.criar('usuario nome@exemplo.com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
    })

    test('Deve rejeitar pontos consecutivos na parte local', () => {
        expect(() => Email.criar('usuario..nome@exemplo.com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
    })

    test('Deve rejeitar a parte local iniciada ou terminada com ponto', () => {
        expect(() => Email.criar('.usuario@exemplo.com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
        expect(() => Email.criar('usuario.@exemplo.com')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
    })

    test('Deve rejeitar a parte local com mais de 64 caracteres', () => {
        expect(() => Email.criar(`${'a'.repeat(65)}@exemplo.com`)).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
    })

    test('Deve aceitar um email com exatamente 120 caracteres', () => {
        const valor = `${'a'.repeat(60)}@${'b'.repeat(55)}.com`
        expect(valor).toHaveLength(120)
        expect(Email.criar(valor).valor).toBe(valor)
    })

    test('Deve rejeitar um email com mais de 120 caracteres', () => {
        const valor = `${'a'.repeat(60)}@${'b'.repeat(56)}.com`
        expect(() => Email.criar(valor)).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_GRANDE }))
    })
})
