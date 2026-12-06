import { Id } from '@/compartilhados/id.ov'

export interface EntidadePropriedades<ID = string | number> {
    id?: ID
}

export default abstract class Entidade<Tipo, Propriedades extends EntidadePropriedades> {
    readonly id: Id
    readonly #propriedades: Readonly<Propriedades>

    constructor(propriedades: Propriedades) {
        this.id = Id.criar(propriedades.id as string)
        this.#propriedades = Object.freeze({ ...propriedades, id: this.id.valor })
    }

    igual(entidade: Entidade<Tipo, Propriedades>): boolean {
        return this.id.igual(entidade.id)
    }

    diferente(entidade: Entidade<Tipo, Propriedades>): boolean {
        return this.id.diferente(entidade.id)
    }

    clonar(novasPropriedades: Partial<Propriedades>, ...argumentos: any[]): Tipo {
        return new (this.constructor as any)(
            {
                ...this.#propriedades,
                ...novasPropriedades
            },
            ...argumentos
        )
    }
}
