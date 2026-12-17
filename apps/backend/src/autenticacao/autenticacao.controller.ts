import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import type AutenticacaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/autenticacao-usuario.caso.de.uso'
import type CriarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/criar-sessao.caso.de.uso'
import type RenovarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/renovar-sessao.caso.de.uso'
import type EncerrarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/encerrar-sessao.caso.de.uso'
import type { Sessao } from '@soluna/modulos/sessoes/modelo/sessao.entidade'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'
import type ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import type { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'

/** O Zod confere só a forma do corpo; o conteúdo é validado pelo domínio. */
const esquemaLogin = z.object({ email: z.string(), senha: z.string() }).strict()
const esquemaRefresh = z.object({
    sub: z.uuid(),
    sid: z.uuid(),
    /** Token de renovação gerado pelo domínio; o formato é do ProvedorTokenRenovacao. */
    jti: z.string().min(1).max(512)
})

export type CasosDeUsoAutenticacao = {
    autenticarUsuario: AutenticacaoUsuarioCasoDeUso
    criarSessao: CriarSessaoCasoDeUso
    validarUsuario: ValidarSessaoUsuarioCasoDeUso
    renovarSessao: RenovarSessaoCasoDeUso
    encerrarSessao: EncerrarSessaoCasoDeUso
}

export class AutenticacaoController {
    constructor(private readonly casos: CasosDeUsoAutenticacao) {}

    async login(request: FastifyRequest, reply: FastifyReply) {
        const usuario = await this.casos.autenticarUsuario.executar(esquemaLogin.parse(request.body))
        const { sessao, tokenRenovacao } = await this.casos.criarSessao.executar({ usuarioId: usuario.id.valor })
        return this.emitirTokens(reply, usuario, sessao, tokenRenovacao)
    }

    async renovarToken(request: FastifyRequest, reply: FastifyReply) {
        const token = esquemaRefresh.safeParse(await request.refreshJwtVerify({ onlyCookie: true }))

        if (!token.success) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Refresh token inválido.')
        }

        const { sub, sid, jti } = token.data
        const usuario = await this.casos.validarUsuario.executar({ idUsuario: sub })
        const { sessao, tokenRenovacao } = await this.casos.renovarSessao.executar({ id: sid, usuarioId: sub, tokenAtual: jti })
        return this.emitirTokens(reply, usuario, sessao, tokenRenovacao)
    }

    async logout(request: FastifyRequest, reply: FastifyReply) {
        let payload: unknown
        try {
            payload = await request.refreshJwtVerify({ onlyCookie: true })
        } catch (erro) {
            if (!(erro instanceof Error) || !('code' in erro) || typeof erro.code !== 'string' || !erro.code.startsWith('FST_JWT_')) {
                throw erro
            }
        }

        const token = esquemaRefresh.safeParse(payload)
        if (token.success) {
            const { sub, sid, jti } = token.data
            const revogada = await this.casos.encerrarSessao.executar({ id: sid, usuarioId: sub, token: jti })
            if (!revogada) {
                reply.clearCookie('refreshToken', { path: '/' })
                throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Não foi possível revogar a sessão.')
            }
        }
        return reply.clearCookie('refreshToken', { path: '/' }).status(204).send()
    }

    /** Único ponto que confere se ainda resta tempo de sessão antes de emitir os tokens. */
    private async emitirTokens(reply: FastifyReply, usuario: Usuario, sessao: Sessao, tokenRenovacao: string) {
        const segundosRestantes = sessao.segundosRestantes(new Date())
        if (segundosRestantes < 1) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Sessão expirada.')
        }

        const tokenDeAcesso = await reply.accessJwtSign(
            {
                sub: usuario.id.valor,
                sid: sessao.id.valor,
                permissao: usuario.permissao
            },
            { expiresIn: Math.min(15 * 60, segundosRestantes) }
        )

        const tokenDeRenovacao = await reply.refreshJwtSign({ sub: usuario.id.valor, sid: sessao.id.valor, jti: tokenRenovacao }, { expiresIn: segundosRestantes })
        return reply
            .setCookie('refreshToken', tokenDeRenovacao, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/',
                maxAge: segundosRestantes
            })
            .status(200)
            .send({ accessToken: tokenDeAcesso })
    }
}
