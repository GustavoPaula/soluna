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

    test('Deve criar um usuário com os valores validados', () => {
        const usuario = Usuario.criar({ ...dados, nomeCompleto: ' Maria Silva ', email: 'Maria@Example.com' })

        expect(usuario.nomeCompleto).toBe(dados.nomeCompleto)
        expect(usuario.email).toBe(dados.email)
        expect(usuario.senha).toBe(hash)
        expect(usuario.permissao).toBe(dados.permissao)
        expect(usuario.deletadoEm).toBeNull()
    })

    test('Deve retornar o primeiro erro de validação dos atributos', () => {
        expect(() => Usuario.criar({ nomeCompleto: '', email: '', senha: 'inválido', permissao: '' })).toThrow(expect.objectContaining({ codigo: Erros.NOME_VAZIO }))
    })

    test('Deve rejeitar uma alteração inválida ao clonar', () => {
        const usuario = Usuario.criar(dados)
        expect(() => usuario.clonar({ email: '' })).toThrow(ErroValidacao)
    })

    test('Deve permitir usuário sem senha', () => {
        const usuario = Usuario.criar({ ...dados, senha: undefined })
        expect(usuario.senha).toBeUndefined()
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
        expect(usuario.senha).toBe(hash)
    })

    test('Deve preservar a data de desativação ao clonar e remover a senha', () => {
        const data = new Date('2026-01-01')
        const copia = Usuario.criar(dados).clonar({ deletadoEm: data }).semSenha()
        expect(copia.deletadoEm).toEqual(data)
        expect(copia.senha).toBeUndefined()
    })

    test('Deve retornar uma nova instância ao alterar cada atributo, sem modificar a original', () => {
        const usuario = Usuario.criar(dados)
        const outroHash = `$2b$12$${'b'.repeat(21)}.${'b'.repeat(30)}.`

        const comNome = usuario.alterarNomeCompleto('Maria Oliveira')
        const comEmail = usuario.alterarEmail('nova@example.com')
        const comSenha = usuario.alterarSenha(outroHash)
        const comPermissao = usuario.alterarPermissao('ADMIN')

        expect(comNome.nomeCompleto).toBe('Maria Oliveira')
        expect(comEmail.email).toBe('nova@example.com')
        expect(comSenha.senha).toBe(outroHash)
        expect(comPermissao.permissao).toBe('ADMIN')
        for (const alterado of [comNome, comEmail, comSenha, comPermissao]) {
            expect(alterado).not.toBe(usuario)
            expect(alterado.igual(usuario)).toBe(true)
        }
        expect(usuario.paraJSON()).toEqual(Usuario.criar({ ...dados, id: usuario.id.valor }).paraJSON())
        expect(usuario.senha).toBe(hash)
    })

    test('Deve rejeitar valores inválidos em cada método de alteração', () => {
        const usuario = Usuario.criar(dados)
        expect(() => usuario.alterarNomeCompleto('Maria')).toThrow(expect.objectContaining({ codigo: Erros.NOME_SEM_SOBRENOME }))
        expect(() => usuario.alterarEmail('invalido')).toThrow(expect.objectContaining({ codigo: Erros.EMAIL_INVALIDO }))
        expect(() => usuario.alterarSenha('senha-sem-hash')).toThrow(expect.objectContaining({ codigo: Erros.SENHA_HASH_INVALIDA }))
        expect(() => usuario.alterarPermissao('GERENTE')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_USUARIO_INVALIDA }))
    })

    test('Deve marcar a data de desativação ao desativar', () => {
        const usuario = Usuario.criar(dados)
        const agora = new Date('2026-12-16T10:00:00.000Z')

        const desativado = usuario.desativar(agora)

        expect(desativado.deletadoEm).toEqual(agora)
        expect(desativado.estaAtivo()).toBe(false)
        expect(usuario.estaAtivo()).toBe(true)
    })

    test('Deve manter a data original ao desativar um usuário já desativado', () => {
        const desativadoEm = new Date('2026-01-01')
        const usuario = Usuario.criar({ ...dados, deletadoEm: desativadoEm })

        expect(usuario.desativar(new Date('2026-12-16')).deletadoEm).toEqual(desativadoEm)
    })

    test('Deve rejeitar uma data de desativação inválida', () => {
        expect(() => Usuario.criar({ ...dados, deletadoEm: new Date('data inválida') })).toThrow(expect.objectContaining({ codigo: Erros.DATA_DESATIVACAO_INVALIDA }))
    })

    test('Deve informar se o usuário é administrador', () => {
        expect(Usuario.criar({ ...dados, permissao: 'ADMIN' }).ehAdmin()).toBe(true)
        expect(Usuario.criar({ ...dados, permissao: 'MEMBRO' }).ehAdmin()).toBe(false)
    })

    test('Deve informar se o usuário é SUPER', () => {
        expect(Usuario.criar({ ...dados, permissao: 'SUPER' }).ehSuper()).toBe(true)
        expect(Usuario.criar({ ...dados, permissao: 'ADMIN' }).ehSuper()).toBe(false)
    })

    test('Deve tratar o usuário SUPER como administrador', () => {
        expect(Usuario.criar({ ...dados, permissao: 'SUPER' }).ehAdmin()).toBe(true)
    })

    test('Deve impedir que o usuário SUPER seja rebaixado ou desativado', () => {
        const superUsuario = Usuario.criar({ ...dados, permissao: 'SUPER' })
        expect(() => superUsuario.alterarPermissao('ADMIN')).toThrow(expect.objectContaining({ codigo: Erros.SUPER_PROTEGIDO }))
        expect(() => superUsuario.desativar(new Date('2026-12-16'))).toThrow(expect.objectContaining({ codigo: Erros.SUPER_PROTEGIDO }))
    })

    test('Deve permitir que o usuário SUPER altere os próprios dados', () => {
        const superUsuario = Usuario.criar({ ...dados, permissao: 'SUPER' })
        expect(superUsuario.alterarNomeCompleto('Maria Oliveira').nomeCompleto).toBe('Maria Oliveira')
        expect(superUsuario.alterarEmail('nova@example.com').email).toBe('nova@example.com')
    })

    test('Deve impedir que a permissão SUPER seja atribuída a um usuário', () => {
        expect(() => Usuario.criar(dados).alterarPermissao('SUPER')).toThrow(expect.objectContaining({ codigo: Erros.PERMISSAO_NAO_ATRIBUIVEL }))
    })

    test('Deve informar se o usuário está ativo', () => {
        expect(Usuario.criar(dados).estaAtivo()).toBe(true)
        expect(Usuario.criar({ ...dados, deletadoEm: new Date('2026-01-01') }).estaAtivo()).toBe(false)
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
