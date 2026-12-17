import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { ErroAplicacao } from '@soluna/modulos/compartilhados/erros/erro-aplicacao'
import { ErroValidacao } from '@soluna/modulos/compartilhados/erros/erro-validacao'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'
import { ErroNaoAutorizado } from '@soluna/modulos/compartilhados/erros/erro-nao-autorizado'
import { ErroNaoEncontrado } from '@soluna/modulos/compartilhados/erros/erro-nao-encontrado'
import { ErroDuplicidade } from '@soluna/modulos/compartilhados/erros/erro-duplicidade'
import { ErroRegraNegocio } from '@soluna/modulos/compartilhados/erros/erro-regra-negocio'
import CodigosErroHttp from '@/compartilhados/codigos-erro-http'

type ClasseErro = abstract new (...argumentos: never[]) => ErroAplicacao

/** Status por classe de erro do domínio. Subclasses herdam o status da classe base. */
const statusPorClasse: ReadonlyArray<readonly [ClasseErro, number]> = [
    [ErroValidacao, 400],
    [ErroNaoAutenticado, 401],
    [ErroNaoAutorizado, 403],
    [ErroNaoEncontrado, 404],
    [ErroDuplicidade, 409],
    [ErroRegraNegocio, 422]
]

export function tratarErros(erro: FastifyError, request: FastifyRequest, reply: FastifyReply) {
    if (erro instanceof ZodError) {
        return reply.status(400).send({ codigo: CodigosErroHttp.DADOS_INVALIDOS, mensagem: 'Dados inválidos.' })
    }

    if (erro instanceof ErroAplicacao) {
        const status = statusPorClasse.find(([Classe]) => erro instanceof Classe)?.[1]
        if (status) {
            return reply.status(status).send({ codigo: erro.codigo, mensagem: erro.message })
        }
    }

    if (typeof erro.code === 'string' && erro.code.startsWith('FST_JWT_')) {
        return reply.status(401).send({ codigo: CodigosErroHttp.TOKEN_INVALIDO, mensagem: 'Token inválido ou expirado.' })
    }

    if (erro.statusCode === 429) {
        return reply.status(429).send({ codigo: CodigosErroHttp.MUITAS_TENTATIVAS, mensagem: 'Muitas tentativas. Aguarde antes de tentar novamente.' })
    }

    if (erro.statusCode && erro.statusCode >= 400 && erro.statusCode < 500) {
        return reply.status(erro.statusCode).send({ codigo: CodigosErroHttp.REQUISICAO_INVALIDA, mensagem: 'Requisição inválida.' })
    }

    request.log.error(erro)
    return reply.status(500).send({ codigo: CodigosErroHttp.ERRO_INTERNO, mensagem: 'Erro interno do servidor.' })
}
