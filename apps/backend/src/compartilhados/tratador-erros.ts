import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'

const statusPorTipo: Record<string, number> = {
    ErroValidacao: 400,
    ErroNaoAutenticado: 401,
    ErroNaoAutorizado: 403,
    ErroNaoEncontrado: 404,
    ErroDuplicidade: 409,
    ErroRegraNegocio: 422
}

export function tratarErros(erro: FastifyError, request: FastifyRequest, reply: FastifyReply) {
    if (erro instanceof ZodError) {
        return reply.status(400).send({ codigo: 'DADOS_INVALIDOS', mensagem: 'Dados inválidos.' })
    }

    const status = Object.hasOwn(statusPorTipo, erro.name) ? statusPorTipo[erro.name] : undefined
    if (status && 'codigo' in erro && typeof erro.codigo === 'string') {
        return reply.status(status).send({ codigo: erro.codigo, mensagem: erro.message })
    }

    if (typeof erro.code === 'string' && erro.code.startsWith('FST_JWT_')) {
        return reply.status(401).send({ codigo: 'TOKEN_INVALIDO', mensagem: 'Token inválido ou expirado.' })
    }

    if (erro.statusCode && erro.statusCode >= 400 && erro.statusCode < 500) {
        return reply.status(erro.statusCode).send({ codigo: 'REQUISICAO_INVALIDA', mensagem: 'Requisição inválida.' })
    }

    request.log.error(erro)
    return reply.status(500).send({ codigo: 'ERRO_INTERNO', mensagem: 'Erro interno do servidor.' })
}
