import { describe, expect, test } from 'vitest'
import { ErroAplicacao } from '@/compartilhados/erros/erro-aplicacao'
import { ErroValidacao } from '@/compartilhados/erros/erro-validacao'
import { ErroDuplicidade } from '@/compartilhados/erros/erro-duplicidade'
import { ErroNaoEncontrado } from '@/compartilhados/erros/erro-nao-encontrado'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@/compartilhados/erros/erro-nao-autorizado'

describe('Erros de aplicação', () => {
    test.each([ErroValidacao, ErroDuplicidade, ErroNaoEncontrado, ErroNaoAutenticado, ErroNaoAutorizado])(
        'Deve preservar código, mensagem e tipo de %s', (TipoErro) => {
            const erro = new TipoErro('CODIGO', 'Mensagem descritiva')
            expect(erro).toBeInstanceOf(Error)
            expect(erro).toBeInstanceOf(ErroAplicacao)
            expect(erro).toBeInstanceOf(TipoErro)
            expect(erro).toMatchObject({ codigo: 'CODIGO', message: 'Mensagem descritiva', name: TipoErro.name })
        }
    )
})
