import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import type AdicionarUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/adicionar-usuario.caso.de.uso'
import type BuscarPerfilUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/buscar-perfil-usuario.caso.de.uso'
import type AlterarEmailCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-email.caso.de.uso'
import type AlterarNomeCompletoCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-nome-completo.caso.de.uso'
import type AlterarSenhaCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-senha.caso.de.uso'
import type AlterarPermissaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-permissao-usuario.caso.de.uso'
import type DesativarUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/desativar-usuario.caso.de.uso'
import type ListarUsuariosCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/listar-usuarios.caso.de.uso'
import { usuarioLogado } from '@/autenticacao/autenticacao.middleware'
import { codificarCursor, esquemaCursor } from '@/usuarios/usuario.cursor'

// O Zod confere só a forma da entrada; o conteúdo (nome, e-mail, senha, permissão) é validado pelo domínio.
const esquemaCadastro = z.object({ nomeCompleto: z.string(), email: z.string(), senha: z.string(), permissao: z.string() }).strict()
const esquemaAlterarNome = z.object({ novoNomeCompleto: z.string() }).strict()
const esquemaAlterarEmail = z.object({ senhaAtual: z.string(), novoEmail: z.string() }).strict()
const esquemaAlterarSenha = z.object({ senhaAtual: z.string(), novaSenha: z.string() }).strict()
const esquemaAlterarPermissao = z.object({ novaPermissao: z.string() }).strict()
const esquemaParametrosId = z.object({ id: z.uuid() }).strict()
const esquemaListagem = z
    .object({
        limite: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(100)).default(20),
        cursor: esquemaCursor.optional()
    })
    .strict()

export type CasosDeUsoUsuario = {
    adicionarUsuario: AdicionarUsuarioCasoDeUso
    buscarPerfil: BuscarPerfilUsuarioCasoDeUso
    listarUsuarios: ListarUsuariosCasoDeUso
    alterarNomeCompleto: AlterarNomeCompletoCasoDeUso
    alterarEmail: AlterarEmailCasoDeUso
    alterarSenha: AlterarSenhaCasoDeUso
    alterarPermissao: AlterarPermissaoUsuarioCasoDeUso
    desativarUsuario: DesativarUsuarioCasoDeUso
}

export class UsuarioController {
    constructor(private readonly casos: CasosDeUsoUsuario) {}

    async cadastrar(request: FastifyRequest, reply: FastifyReply) {
        const dados = esquemaCadastro.parse(request.body)
        const usuario = await this.casos.adicionarUsuario.executar(dados, usuarioLogado(request).id.valor)
        return reply.status(201).send({ id: usuario.id.valor })
    }

    async perfil(request: FastifyRequest) {
        const usuario = await this.casos.buscarPerfil.executar({ idUsuario: usuarioLogado(request).id.valor })
        return usuario.paraJSON()
    }

    async listar(request: FastifyRequest) {
        const dados = esquemaListagem.parse(request.query)
        const resultado = await this.casos.listarUsuarios.executar(
            {
                limite: dados.limite,
                ...(dados.cursor && { cursor: dados.cursor })
            },
            usuarioLogado(request).id.valor
        )
        return {
            usuarios: resultado.usuarios.map((usuario) => usuario.paraJSON()),
            proximoCursor: resultado.proximoCursor ? codificarCursor(resultado.proximoCursor) : null,
            temProximaPagina: resultado.proximoCursor !== null
        }
    }

    async alterarNome(request: FastifyRequest, reply: FastifyReply) {
        const dados = esquemaAlterarNome.parse(request.body)
        await this.casos.alterarNomeCompleto.executar(dados, usuarioLogado(request).id.valor)
        return reply.status(204).send()
    }

    async alterarEmail(request: FastifyRequest, reply: FastifyReply) {
        const dados = esquemaAlterarEmail.parse(request.body)
        await this.casos.alterarEmail.executar(dados, usuarioLogado(request).id.valor)
        return reply.status(204).send()
    }

    async alterarSenha(request: FastifyRequest, reply: FastifyReply) {
        const dados = esquemaAlterarSenha.parse(request.body)
        await this.casos.alterarSenha.executar({ ...dados, sessaoAtualId: request.user.sid }, usuarioLogado(request).id.valor)
        return reply.status(204).send()
    }

    async alterarPermissao(request: FastifyRequest, reply: FastifyReply) {
        const { id: idUsuario } = esquemaParametrosId.parse(request.params)
        const { novaPermissao } = esquemaAlterarPermissao.parse(request.body)
        await this.casos.alterarPermissao.executar({ idUsuario, novaPermissao }, usuarioLogado(request).id.valor)
        return reply.status(204).send()
    }

    async desativar(request: FastifyRequest, reply: FastifyReply) {
        const { id: idUsuario } = esquemaParametrosId.parse(request.params)
        await this.casos.desativarUsuario.executar({ idUsuario }, usuarioLogado(request).id.valor)
        return reply.status(204).send()
    }
}
