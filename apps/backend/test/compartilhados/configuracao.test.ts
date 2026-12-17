import { describe, expect, test } from 'vitest'
import { validarConfiguracao } from '@/compartilhados/configuracao'

describe('Configuração do backend', () => {
    const obrigatorias = {
        DATABASE_URL: 'postgresql://usuario:senha@localhost:5432/soluna?schema=public',
        JWT_ACESSO_SEGREDO: 'a'.repeat(32),
        JWT_RENOVACAO_SEGREDO: 'b'.repeat(32)
    }

    test('Deve aceitar o ambiente sem as variáveis do banco usadas só pelo Docker', () => {
        expect(() => validarConfiguracao(obrigatorias)).not.toThrow()
    })

    test('Deve aplicar os valores padrão às variáveis opcionais ausentes ou vazias', () => {
        const vazias = { NODE_ENV: '', PORTA: '', NIVEL_LOG: ' ', PROXIES_CONFIAVEIS: '', ACESSO_TOKEN_SEGUNDOS: '', BCRYPT_CUSTO: undefined }

        for (const variaveis of [obrigatorias, { ...obrigatorias, ...vazias }]) {
            expect(validarConfiguracao(variaveis)).toMatchObject({
                NODE_ENV: 'development',
                PORTA: 3333,
                NIVEL_LOG: 'info',
                PROXIES_CONFIAVEIS: 0,
                ACESSO_TOKEN_SEGUNDOS: 900,
                BCRYPT_CUSTO: 10
            })
        }
    })

    test('Deve converter para número as variáveis numéricas informadas', () => {
        const configuracao = validarConfiguracao({ ...obrigatorias, PORTA: '8080', ACESSO_TOKEN_SEGUNDOS: '300', BCRYPT_CUSTO: '12' })

        expect(configuracao).toMatchObject({ PORTA: 8080, ACESSO_TOKEN_SEGUNDOS: 300, BCRYPT_CUSTO: 12 })
    })

    test('Deve recusar custo de bcrypt fora do intervalo permitido', () => {
        for (const custo of ['9', '15', '10.5', 'abc']) {
            expect(() => validarConfiguracao({ ...obrigatorias, BCRYPT_CUSTO: custo })).toThrow(/BCRYPT_CUSTO/)
        }
    })

    test('Deve recusar validade do access token fora do intervalo permitido', () => {
        for (const segundos of ['59', '3601']) {
            expect(() => validarConfiguracao({ ...obrigatorias, ACESSO_TOKEN_SEGUNDOS: segundos })).toThrow(/ACESSO_TOKEN_SEGUNDOS/)
        }
    })

    test('Deve recusar número de proxies confiáveis negativo, fracionário ou acima de 5', () => {
        for (const valor of ['-1', '1.5', '6']) {
            expect(() => validarConfiguracao({ ...obrigatorias, PROXIES_CONFIAVEIS: valor })).toThrow(/PROXIES_CONFIAVEIS/)
        }
    })

    test('Deve recusar ambiente de execução desconhecido', () => {
        expect(() => validarConfiguracao({ ...obrigatorias, NODE_ENV: 'homologacao' })).toThrow(/NODE_ENV/)
    })

    test('Deve recusar URL de banco que não seja do PostgreSQL', () => {
        for (const url of ['mysql://localhost/soluna', 'localhost:5432']) {
            expect(() => validarConfiguracao({ ...obrigatorias, DATABASE_URL: url })).toThrow(/DATABASE_URL/)
        }
    })

    test('Deve recusar segredos JWT curtos ou iguais', () => {
        const casos = [
            { JWT_ACESSO_SEGREDO: 'curto' },
            { JWT_RENOVACAO_SEGREDO: 'curto' },
            { JWT_RENOVACAO_SEGREDO: obrigatorias.JWT_ACESSO_SEGREDO }
        ]
        for (const caso of casos) {
            expect(() => validarConfiguracao({ ...obrigatorias, ...caso })).toThrow(/JWT_(ACESSO|RENOVACAO)_SEGREDO/)
        }
    })

    test('Deve exigir as variáveis obrigatórias', () => {
        for (const ausente of Object.keys(obrigatorias)) {
            const variaveis: Record<string, string> = { ...obrigatorias }
            delete variaveis[ausente]
            expect(() => validarConfiguracao(variaveis)).toThrow(new RegExp(ausente))
        }
    })
})
