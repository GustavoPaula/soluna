import { vi } from 'vitest'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { construirApp, type OpcoesApp } from '@/app'
import { CryptoTokenRenovacao } from '@/sessoes/crypto-token-renovacao.provedor'
import { SessaoMemoria } from '@/test/sessoes/sessao.memoria'

/** Usuário MEMBRO ativo devolvido pelo repositório falso, salvo quando o teste trocar. */
export const usuarioTeste = Usuario.criar({
    nomeCompleto: 'Maria Silva',
    email: 'maria@example.com',
    permissao: 'MEMBRO',
    senha: `$2b$12$${'a'.repeat(21)}.${'a'.repeat(30)}.`
})

/** Cria o app real com segredos de teste, repositório de usuários e hash de senha falsos, sessões em memória e tokens de renovação reais. */
export async function construirAppTeste(opcoes: Partial<Omit<OpcoesApp, 'adaptadores'>> = {}) {
    const verificarBanco = vi.fn().mockResolvedValue(undefined)
    const repositorio = {
        salvar: vi.fn().mockResolvedValue(undefined),
        atualizar: vi.fn().mockResolvedValue(undefined),
        listar: vi.fn().mockResolvedValue({ usuarios: [], proximoCursor: null }),
        buscarPorEmail: vi.fn().mockResolvedValue(usuarioTeste),
        buscarPorId: vi.fn().mockResolvedValue(usuarioTeste)
    }
    const hashSenha = {
        comparar: vi.fn().mockResolvedValue(true),
        gerar: vi.fn().mockResolvedValue(usuarioTeste.senha)
    }
    const sessoes = new SessaoMemoria()

    const app = await construirApp({
        segredoAcesso: 'segredo-de-acesso-para-testes-123',
        segredoRenovacao: 'segredo-de-renovacao-para-testes-123',
        adaptadores: { usuarios: repositorio, hashSenha, sessoes, tokensRenovacao: new CryptoTokenRenovacao() },
        verificarBanco,
        ...opcoes
    })

    return { app, repositorio, hashSenha, sessoes, verificarBanco }
}
