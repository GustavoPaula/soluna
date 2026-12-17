import { construirApp, type OpcoesApp } from '@/app'

/** Cria o app real com segredos próprios para os testes. */
export function construirAppTeste(opcoes: Partial<OpcoesApp> = {}) {
    return construirApp({
        segredoAcesso: 'segredo-de-acesso-para-testes-123',
        segredoRenovacao: 'segredo-de-renovacao-para-testes-123',
        ...opcoes
    })
}
