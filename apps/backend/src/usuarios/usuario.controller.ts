import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type ProvedorHashSenha from '@soluna/modulos/usuarios/provedores/hash-senha.provedor'
import type SessaoRepositorio from '@soluna/modulos/sessoes/provedores/sessao.repositorio'
import AdicionarUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/adicionar-usuario.caso.de.uso'
import BuscarPerfilUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/buscar-perfil-usuario.caso.de.uso'
import AlterarEmailCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-email.caso.de.uso'
import AlterarNomeCompletoCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-nome-completo.caso.de.uso'
import AlterarSenhaCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-senha.caso.de.uso'
import AlterarPermissaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-permissao-usuario.caso.de.uso'
import DesativarUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/desativar-usuario.caso.de.uso'
import ListarUsuariosCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/listar-usuarios.caso.de.uso'
import { PERMISSOES } from '@soluna/modulos/usuarios/modelo/permissao-usuario.ov'
import { codificarCursor, esquemaCursor } from '@/usuarios/usuario.cursor'

const esquemaListagemUsuarios = z
    .object({
        limite: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(100)).default(20),
        cursor: esquemaCursor.optional()
    })
    .strict()

export class UsuarioController {
    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly hashSenha: ProvedorHashSenha,
        private readonly sessoes: SessaoRepositorio
    ) {}

    async cadastrar(request: FastifyRequest, reply: FastifyReply) {
        const dados = z.object({ nomeCompleto: z.string(), email: z.string(), senha: z.string(), permissao: z.string() }).strict().parse(request.body)
        await new AdicionarUsuarioCasoDeUso(this.repositorio, this.hashSenha).executar(dados, request.user.sub)
        return reply.status(201).send()
    }

    async perfil(request: FastifyRequest) {
        const usuario = await new BuscarPerfilUsuarioCasoDeUso(this.repositorio).executar({ idUsuario: request.user.sub })
        return usuario.paraJSON()
    }

    async listar(request: FastifyRequest) {
        const dados = esquemaListagemUsuarios.parse(request.query)
        const resultado = await new ListarUsuariosCasoDeUso(this.repositorio).executar(
            {
                limite: dados.limite,
                ...(dados.cursor && { cursor: dados.cursor })
            },
            request.user.sub
        )
        return {
            usuarios: resultado.usuarios.map((usuario) => usuario.paraJSON()),
            proximoCursor: resultado.proximoCursor ? codificarCursor(resultado.proximoCursor) : null,
            temProximaPagina: resultado.proximoCursor !== null
        }
    }

    async alterarNome(request: FastifyRequest, reply: FastifyReply) {
        const dados = z.object({ novoNomeCompleto: z.string() }).strict().parse(request.body)
        await new AlterarNomeCompletoCasoDeUso(this.repositorio).executar(dados, request.user.sub)
        return reply.status(204).send()
    }

    async alterarEmail(request: FastifyRequest, reply: FastifyReply) {
        const dados = z.object({ novoEmail: z.string() }).strict().parse(request.body)
        await new AlterarEmailCasoDeUso(this.repositorio).executar(dados, request.user.sub)
        return reply.status(204).send()
    }

    async alterarSenha(request: FastifyRequest, reply: FastifyReply) {
        const dados = z.object({ novaSenha: z.string() }).strict().parse(request.body)
        await new AlterarSenhaCasoDeUso(this.repositorio, this.hashSenha).executar(dados, request.user.sub)
        return reply.status(204).send()
    }

    async alterarPermissao(request: FastifyRequest, reply: FastifyReply) {
        const { id: idUsuario } = z.object({ id: z.uuid() }).parse(request.params)
        const { novaPermissao } = z
            .object({ novaPermissao: z.enum(PERMISSOES) })
            .strict()
            .parse(request.body)

        await new AlterarPermissaoUsuarioCasoDeUso(this.repositorio).executar({ idUsuario, novaPermissao }, request.user.sub)
        return reply.status(204).send()
    }

    async desativar(request: FastifyRequest, reply: FastifyReply) {
        const { id: idUsuario } = z.object({ id: z.uuid() }).parse(request.params)
        await new DesativarUsuarioCasoDeUso(this.repositorio, this.sessoes).executar({ idUsuario }, request.user.sub)
        return reply.status(204).send()
    }
}
