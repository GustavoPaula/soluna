import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { agendarLimpezaSessoes } from '@/sessoes/limpeza-sessoes'

describe('Agendamento da limpeza de sessões', () => {
    const log = { info: vi.fn(), error: vi.fn() }

    beforeEach(() => {
        vi.useFakeTimers()
        log.info.mockReset()
        log.error.mockReset()
    })
    afterEach(() => vi.useRealTimers())

    test('Deve limpar ao iniciar e depois a cada intervalo até ser cancelado', async () => {
        const limparSessoes = { executar: vi.fn().mockResolvedValue(2) }
        const cancelar = agendarLimpezaSessoes(limparSessoes, log, 1000)
        expect(limparSessoes.executar).toHaveBeenCalledTimes(1)

        await vi.advanceTimersByTimeAsync(2000)
        expect(limparSessoes.executar).toHaveBeenCalledTimes(3)
        expect(log.info).toHaveBeenCalledWith({ apagadas: 2 }, expect.any(String))

        cancelar()
        await vi.advanceTimersByTimeAsync(5000)
        expect(limparSessoes.executar).toHaveBeenCalledTimes(3)
    })

    test('Deve registrar a falha no log e continuar tentando no próximo intervalo', async () => {
        const erro = new Error('banco fora do ar')
        const limparSessoes = { executar: vi.fn().mockRejectedValueOnce(erro).mockResolvedValue(0) }
        const cancelar = agendarLimpezaSessoes(limparSessoes, log, 1000)

        await vi.advanceTimersByTimeAsync(0)
        expect(log.error).toHaveBeenCalledWith({ err: erro }, expect.any(String))

        await vi.advanceTimersByTimeAsync(1000)
        expect(limparSessoes.executar).toHaveBeenCalledTimes(2)
        expect(log.info).toHaveBeenCalledWith({ apagadas: 0 }, expect.any(String))
        cancelar()
    })
})
