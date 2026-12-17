import { describe, expect, test } from 'vitest'
import { validate } from 'uuid'
import Entidade, { type EntidadePropriedades } from '@/compartilhados/entidade'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'

interface PessoaPropriedades extends EntidadePropriedades {
    nome: string
}

class Pessoa extends Entidade<Pessoa, PessoaPropriedades> {
    readonly nome: string

    constructor(
        propriedades: PessoaPropriedades,
        readonly origem = 'padrão'
    ) {
        super(propriedades)
        this.nome = propriedades.nome
    }
}

describe('Entidade', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000'
    const outroId = '550e8400-e29b-41d4-a716-446655440001'

    test('Deve gerar um ID quando nenhum for informado', () => {
        const pessoa = new Pessoa({ nome: 'Ana' })

        expect(validate(pessoa.id.valor)).toBe(true)
    })

    test('Deve manter inalterado o objeto de propriedades informado', () => {
        const propriedades: PessoaPropriedades = { nome: 'Ana' }

        new Pessoa(propriedades)

        expect(propriedades).toEqual({ nome: 'Ana' })
    })

    test('Deve normalizar o ID informado', () => {
        const pessoa = new Pessoa({ id: ` ${id.toUpperCase()} `, nome: 'Ana' })

        expect(pessoa.id.valor).toBe(id)
    })

    test('Deve rejeitar um ID inválido', () => {
        expect(() => new Pessoa({ id: 'inválido', nome: 'Ana' })).toThrow(ErroValidacao)
    })

    test('Deve comparar entidades por seus IDs', () => {
        const pessoa = new Pessoa({ id, nome: 'Ana' })
        const mesmoId = new Pessoa({ id, nome: 'Bia' })
        const idDiferente = new Pessoa({ id: outroId, nome: 'Ana' })

        expect(pessoa.igual(mesmoId)).toBe(true)
        expect(pessoa.igual(idDiferente)).toBe(false)
        expect(pessoa.diferente(mesmoId)).toBe(false)
        expect(pessoa.diferente(idDiferente)).toBe(true)
    })

    test('Deve criar uma nova instância da mesma classe ao clonar', () => {
        const pessoa = new Pessoa({ id, nome: 'Ana' })

        const clone = pessoa.clonar({})

        expect(clone).toBeInstanceOf(Pessoa)
        expect(clone).not.toBe(pessoa)
        expect(clone.id.valor).toBe(id)
    })

    test('Deve mesclar as propriedades alteradas ao clonar sem modificar a original', () => {
        const pessoa = new Pessoa({ id, nome: 'Ana' })

        const clone = pessoa.clonar({ nome: 'Bia' })

        expect(clone.nome).toBe('Bia')
        expect(pessoa.nome).toBe('Ana')
    })

    test('Deve repassar argumentos adicionais ao construtor ao clonar', () => {
        const pessoa = new Pessoa({ id, nome: 'Ana' })

        expect(pessoa.clonar({}, 'importada').origem).toBe('importada')
    })

    test('Deve permitir informar outro ID ao clonar', () => {
        const pessoa = new Pessoa({ id, nome: 'Ana' })

        const comNovoId = pessoa.clonar({ id: outroId })

        expect(comNovoId.id.valor).toBe(outroId)
        expect(comNovoId.diferente(pessoa)).toBe(true)
    })
})
