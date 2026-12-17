import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import Erros from '@/compartilhados/erros/constantes-erros'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import { Sessao } from '@/sessoes/modelo/sessao.entidade'
import CriarSessaoCasoDeUso from '@/sessoes/casos-de-uso/criar-sessao.caso.de.uso'
import ValidarSessaoCasoDeUso from '@/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import RenovarSessaoCasoDeUso from '@/sessoes/casos-de-uso/renovar-sessao.caso.de.uso'
import EncerrarSessaoCasoDeUso from '@/sessoes/casos-de-uso/encerrar-sessao.caso.de.uso'
import LimparSessoesEncerradasCasoDeUso from '@/sessoes/casos-de-uso/limpar-sessoes-encerradas.caso.de.uso'

describe('Casos de uso de sessão', () => {
    const usuarioId = '4fbdaee1-3492-45d3-8539-d87e4d99cce0'
    const agora = new Date('2026-01-01T00:00:00Z')
    const sha256 = (valor: string) => createHash('sha256').update(valor).digest('hex')
    const tokenAtual = 'token-atual'
    const tokenNovo = 'token-novo'
    const sessao = Sessao.iniciar({ usuarioId, refreshTokenHash: sha256(tokenAtual), agora })

    function repositorio() {
        return {
            criar: vi.fn().mockResolvedValue(undefined),
            buscarAtiva: vi.fn().mockResolvedValue(sessao),
            rotacionar: vi.fn().mockResolvedValue(true),
            revogar: vi.fn().mockResolvedValue(true),
            revogarTodasDoUsuario: vi.fn(),
            revogarOutrasDoUsuario: vi.fn(),
            removerEncerradas: vi.fn().mockResolvedValue(3)
        }
    }

    /** Provedor falso: sempre gera `tokenNovo` e usa SHA-256 de verdade no hash. */
    function tokens() {
        return { gerar: vi.fn().mockReturnValue(tokenNovo), hash: vi.fn(sha256) }
    }

    test('Deve criar e persistir uma sessão que expira em 7 dias', async () => {
        const repo = repositorio()

        const { sessao: criada } = await new CriarSessaoCasoDeUso(repo, tokens()).executar({ usuarioId, agora })

        expect(repo.criar).toHaveBeenCalledExactlyOnceWith(criada)
        expect(criada.usuarioId).toBe(usuarioId)
        expect(criada.expiraEm).toEqual(new Date('2026-01-08T00:00:00Z'))
    })

    test('Deve gravar somente o hash do token de renovação ao criar a sessão', async () => {
        const { sessao: criada, tokenRenovacao } = await new CriarSessaoCasoDeUso(repositorio(), tokens()).executar({ usuarioId, agora })

        expect(tokenRenovacao).toBe(tokenNovo)
        expect(criada.refreshTokenHash).toBe(sha256(tokenNovo))
        expect(criada.refreshTokenHash).not.toBe(tokenRenovacao)
    })

    test('Deve retornar a sessão ativa ao validar', async () => {
        const repo = repositorio()

        await expect(new ValidarSessaoCasoDeUso(repo).executar({ id: sessao.id.valor, usuarioId, agora })).resolves.toBe(sessao)
        expect(repo.buscarAtiva).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, agora)
    })

    test('Deve rejeitar a validação de sessão inexistente, revogada ou expirada', async () => {
        const repo = repositorio()
        const validar = new ValidarSessaoCasoDeUso(repo)
        const respostas = [null, sessao.clonar({ revogadaEm: agora }), sessao]
        const instantes = [agora, agora, sessao.expiraEm]

        for (const [indice, resposta] of respostas.entries()) {
            repo.buscarAtiva.mockResolvedValueOnce(resposta)
            const resultado = validar.executar({ id: sessao.id.valor, usuarioId, agora: instantes[indice]! })
            await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutenticado)
            await expect(resultado).rejects.toMatchObject({ codigo: Erros.SESSAO_INVALIDA })
        }
    })

    test('Deve trocar o hash do token atual pelo hash do novo token ao renovar', async () => {
        const repo = repositorio()

        await new RenovarSessaoCasoDeUso(repo, tokens()).executar({ id: sessao.id.valor, usuarioId, tokenAtual, agora })

        expect(repo.rotacionar).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, sha256(tokenAtual), sha256(tokenNovo), agora)
    })

    test('Deve devolver um novo token diferente do anterior ao renovar a sessão', async () => {
        const { sessao: renovada, tokenRenovacao } = await new RenovarSessaoCasoDeUso(repositorio(), tokens()).executar({ id: sessao.id.valor, usuarioId, tokenAtual, agora })

        expect(tokenRenovacao).toBe(tokenNovo)
        expect(tokenRenovacao).not.toBe(tokenAtual)
        expect(renovada.id).toEqual(sessao.id)
        expect(renovada.refreshTokenHash).toBe(sha256(tokenNovo))
    })

    test('Deve rejeitar a renovação de sessão inexistente, revogada ou expirada sem trocar o token', async () => {
        const repo = repositorio()
        const renovar = new RenovarSessaoCasoDeUso(repo, tokens())
        const respostas = [null, sessao.clonar({ revogadaEm: agora }), sessao]
        const instantes = [agora, agora, sessao.expiraEm]

        for (const [indice, resposta] of respostas.entries()) {
            repo.buscarAtiva.mockResolvedValueOnce(resposta)
            const resultado = renovar.executar({ id: sessao.id.valor, usuarioId, tokenAtual, agora: instantes[indice]! })
            await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutenticado)
            await expect(resultado).rejects.toMatchObject({ codigo: Erros.SESSAO_INVALIDA })
        }
        expect(repo.rotacionar).not.toHaveBeenCalled()
    })

    test('Deve rejeitar a renovação com um token que já foi trocado', async () => {
        const repo = repositorio()
        repo.rotacionar.mockResolvedValue(false)

        const resultado = new RenovarSessaoCasoDeUso(repo, tokens()).executar({ id: sessao.id.valor, usuarioId, tokenAtual, agora })
        await expect(resultado).rejects.toBeInstanceOf(ErroNaoAutenticado)
        await expect(resultado).rejects.toMatchObject({ codigo: Erros.SESSAO_INVALIDA })
    })

    test('Deve revogar a sessão pelo hash do token ao encerrar', async () => {
        const repo = repositorio()

        await new EncerrarSessaoCasoDeUso(repo, tokens()).executar({ id: sessao.id.valor, usuarioId, token: tokenAtual, agora })

        expect(repo.revogar).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, sha256(tokenAtual), agora)
    })

    test('Deve retornar se a sessão foi revogada ao encerrar', async () => {
        const repo = repositorio()
        const encerrar = new EncerrarSessaoCasoDeUso(repo, tokens())

        await expect(encerrar.executar({ id: sessao.id.valor, usuarioId, token: tokenAtual, agora })).resolves.toBe(true)

        repo.revogar.mockResolvedValue(false)
        await expect(encerrar.executar({ id: sessao.id.valor, usuarioId, token: tokenAtual, agora })).resolves.toBe(false)
    })

    describe('quando a data não for informada', () => {
        const momentoAtual = new Date('2026-03-10T12:00:00Z')

        beforeEach(() => {
            vi.useFakeTimers()
            vi.setSystemTime(momentoAtual)
        })

        afterEach(() => {
            vi.useRealTimers()
        })

        test('Deve iniciar a sessão no momento atual ao criar', async () => {
            const { sessao: criada } = await new CriarSessaoCasoDeUso(repositorio(), tokens()).executar({ usuarioId })

            expect(criada.criadaEm).toEqual(momentoAtual)
        })

        test('Deve validar a sessão no momento atual', async () => {
            const repo = repositorio()
            repo.buscarAtiva.mockResolvedValue(Sessao.iniciar({ usuarioId, refreshTokenHash: sha256(tokenAtual), agora: momentoAtual }))

            await new ValidarSessaoCasoDeUso(repo).executar({ id: sessao.id.valor, usuarioId })

            expect(repo.buscarAtiva).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, momentoAtual)
        })

        test('Deve renovar a sessão no momento atual', async () => {
            const repo = repositorio()
            repo.buscarAtiva.mockResolvedValue(Sessao.iniciar({ usuarioId, refreshTokenHash: sha256(tokenAtual), agora: momentoAtual }))

            await new RenovarSessaoCasoDeUso(repo, tokens()).executar({ id: sessao.id.valor, usuarioId, tokenAtual })

            expect(repo.buscarAtiva).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, momentoAtual)
            expect(repo.rotacionar).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, sha256(tokenAtual), sha256(tokenNovo), momentoAtual)
        })

        test('Deve encerrar a sessão no momento atual', async () => {
            const repo = repositorio()

            await new EncerrarSessaoCasoDeUso(repo, tokens()).executar({ id: sessao.id.valor, usuarioId, token: tokenAtual })

            expect(repo.revogar).toHaveBeenCalledExactlyOnceWith(sessao.id.valor, usuarioId, sha256(tokenAtual), momentoAtual)
        })
    })

    test('Deve apagar as sessões encerradas há mais de 7 dias e retornar quantas foram apagadas', async () => {
        const repo = repositorio()

        const apagadas = await new LimparSessoesEncerradasCasoDeUso(repo).executar({ agora })

        expect(apagadas).toBe(3)
        expect(repo.removerEncerradas).toHaveBeenCalledExactlyOnceWith(new Date('2025-12-25T00:00:00Z'))
    })
})
