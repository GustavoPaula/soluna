import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import AutenticacaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/autenticacao-usuario.caso.de.uso'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'
import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type CriptografiaRepositorio from '@soluna/modulos/usuarios/provedores/criptografia.repositorio'
import type { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { ErroNaoAutenticado } from '@soluna/modulos/compartilhados/erros/erro-nao-autenticado'

const esquemaLogin = z.object({
    email: z.email(),
    senha: z.string().min(1)
})

export default class AutenticacaoController {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly criptografia: CriptografiaRepositorio
    ) {}

    async login(request: FastifyRequest, reply: FastifyReply) {
        const dados = esquemaLogin.parse(request.body)
        const casoDeUso = new AutenticacaoUsuarioCasoDeUso(this.repositorio, this.criptografia)
        const usuario = await casoDeUso.executar(dados)

        return this.emitirTokens(reply, usuario)
    }

    async renovarToken(request: FastifyRequest, reply: FastifyReply) {
        const token = await request.refreshJwtVerify<{ sub: string }>({ onlyCookie: true })
        if (typeof token.sub !== 'string' || !token.sub) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Refresh token inválido.')
        }

        const usuario = await this.repositorio.buscarPorId(token.sub)
        if (!usuario || usuario.deletadoEm !== null) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Refresh token inválido.')
        }

        return this.emitirTokens(reply, usuario)
    }

    private async emitirTokens(reply: FastifyReply, usuario: Usuario) {
        const tokenDeAcesso = await reply.accessJwtSign(
            { sub: usuario.id.valor, permissao: usuario.permissao },
            { expiresIn: '15m' }
        )
        const tokenDeRenovacao = await reply.refreshJwtSign(
            { sub: usuario.id.valor },
            { expiresIn: '7d' }
        )

        return reply
            .setCookie('refreshToken', tokenDeRenovacao, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/',
                maxAge: 7 * 24 * 60 * 60
            })
            .status(200)
            .send({ accessToken: tokenDeAcesso })
    }
}
