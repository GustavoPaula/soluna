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

    test('Deve gerar um ID e preserva as propriedades sem alterar o objeto original', () => {
        const propriedades: PessoaPropriedades = { nome: 'Ana' }
        const pessoa = new Pessoa(propriedades)

        expect(validate(pessoa.id.valor)).toBe(true)
        expect(pessoa.clonar({}).id.valor).toBe(pessoa.id.valor)
        expect(propriedades).toEqual({ nome: 'Ana' })
    })

    test('Deve normalizar o ID informado e rejeitar IDs inválidos', () => {
        const pessoa = new Pessoa({ id: ` ${id.toUpperCase()} `, nome: 'Ana' })
        expect(pessoa.id.valor).toBe(id)
        expect(pessoa.clonar({}).id.valor).toBe(id)
        expect(() => new Pessoa({ id: 'inválido', nome: 'Ana' })).toThrow(
            ErroValidacao
        )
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

    test('Deve clonar a entidade, mescla propriedades e repassar argumentos ao construtor', () => {
        const pessoa = new Pessoa({ id, nome: 'Ana' })
        const clonar = pessoa.clonar({ nome: 'Bia' }, 'importada')

        expect(clonar).toBeInstanceOf(Pessoa)
        expect(clonar).not.toBe(pessoa)
        expect(clonar.id.valor).toBe(id)
        expect(clonar.nome).toBe('Bia')
        expect(clonar.origem).toBe('importada')
        expect(pessoa.id.valor).toBe(id)
        expect(pessoa.nome).toBe('Ana')

        const comNovoId = pessoa.clonar({ id: outroId, nome: 'Bia' })
        expect(comNovoId.id.valor).toBe(outroId)
        expect(comNovoId.diferente(pessoa)).toBe(true)
    })
})
