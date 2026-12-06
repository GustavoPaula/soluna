import { describe, expect, test } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import { Usuario, type UsuarioPropriedades } from '@/usuarios/modelo/usuario.entidade'

describe('Usuario', () => {
    const hash = `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
    const dados: UsuarioPropriedades = {
        nomeCompleto: 'Maria Silva',
        email: 'maria@example.com',
        senha: hash,
        permissao: 'MEMBRO'
    }

    test('Deve criar um usuário com os valores validados e acesso aos objetos de valor', () => {
        const usuario = Usuario.criar(dados)

        expect(usuario.$nomeCompleto.valor).toBe(dados.nomeCompleto)
        expect(usuario.$email.valor).toBe(dados.email)
        expect(usuario.$senha?.valor).toBe(hash)
        expect(usuario.$permissao.valor).toBe(dados.permissao)
    })

    test('Deve retornar o primeiro erro de validação dos atributos', () => {
        expect(() => Usuario.criar({ nomeCompleto: '', email: '', senha: 'inválido', permissao: '' }))
            .toThrow(expect.objectContaining({ codigo: Erros.NOME_VAZIO }))
    })

    test('Deve rejeitar uma alteração inválida ao clonar', () => {
        const usuario = Usuario.criar(dados)
        expect(() => usuario.clonar({ email: '' })).toThrow(ErroValidacao)
    })

    test('Deve permitir usuário sem senha', () => {
        const usuario = Usuario.criar({ ...dados, senha: undefined })
        expect(usuario.senha).toBeUndefined()
        expect(usuario.$senha).toBeUndefined()
    })

    test('Deve clonar com alterações parciais preservando a identidade e os demais valores', () => {
        const usuario = Usuario.criar(dados)
        const clonar = usuario.clonar({ email: 'nova@example.com' })
        expect(clonar.id.valor).toBe(usuario.id.valor)
        expect(clonar.email).toBe('nova@example.com')
        expect(clonar.senha).toBe(hash)
        expect(usuario.email).toBe(dados.email)
    })

    test('Deve remover o hash da cópia sem alterar o usuário original', () => {
        const usuario = Usuario.criar(dados)
        const copia = usuario.semSenha()
        expect(copia.id.valor).toBe(usuario.id.valor)
        expect(copia.senha).toBeUndefined()
        expect(copia.$senha).toBeUndefined()
        expect(usuario.senha).toBe(hash)
    })

    test('Deve preservar a data de desativação ao clonar e remover a senha', () => {
        const data = new Date('2026-01-01')
        const copia = Usuario.criar(dados).clonar({ deletadoEm: data }).semSenha()
        expect(copia.deletadoEm).toEqual(data)
        expect(copia.senha).toBeUndefined()
    })

    test('Deve retornar os dados públicos com ID em texto ao chamar paraJSON', () => {
        const usuario = Usuario.criar(dados)
        expect(usuario.paraJSON()).toEqual({
            id: usuario.id.valor,
            nomeCompleto: dados.nomeCompleto,
            email: dados.email,
            permissao: dados.permissao
        })
    })

    test('Deve omitir o hash e as propriedades internas na serialização e no espalhamento', () => {
        const usuario = Usuario.criar(dados)
        expect(JSON.parse(JSON.stringify(usuario))).toEqual({
            id: { valor: usuario.id.valor },
            nomeCompleto: dados.nomeCompleto,
            email: dados.email,
            permissao: dados.permissao,
            deletadoEm: null
        })
        expect(JSON.stringify({ ...usuario })).not.toContain(hash)
        expect(JSON.stringify(usuario.semSenha())).not.toContain(hash)
    })
})
