import type { ClientePrisma } from '@soluna/bd/prisma/client'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@soluna/modulos/usuarios/provedores/listagem-usuarios'
import { ErroDuplicidade } from '@soluna/modulos/compartilhados/erros/erro-duplicidade'
import { ErroNaoEncontrado } from '@soluna/modulos/compartilhados/erros/erro-nao-encontrado'
import Erros from '@soluna/modulos/compartilhados/erros/constantes-erros'
import { ehErroPrisma, restricaoUnicaViolada } from '@/compartilhados/erros-prisma'

/** Restrição única do e-mail criada pela migração de usuários. */
const RESTRICAO_EMAIL = 'usuarios_email_key'

/**
 * Converte as recusas do banco em erros do domínio: e-mail repetido (por exemplo, dois cadastros simultâneos)
 * e atualização de usuário que não existe mais. Os demais erros seguem como estão.
 */
function converterErroGravacao(erro: unknown): never {
    if (ehErroPrisma(erro, 'P2002') && restricaoUnicaViolada(erro) === RESTRICAO_EMAIL) {
        throw new ErroDuplicidade(Erros.EMAIL_JA_CADASTRADO, 'O e-mail já está cadastrado')
    }
    if (ehErroPrisma(erro, 'P2025')) {
        throw new ErroNaoEncontrado(Erros.USUARIO_NAO_ENCONTRADO, 'Usuário não encontrado')
    }
    throw erro
}

export class UsuarioPrisma implements UsuarioRepositorio {
    constructor(private readonly prisma: ClientePrisma) {}

    async salvar(usuario: Usuario): Promise<void> {
        // Só acontece por erro de programação: o domínio sempre cria o usuário com o hash. Por isso responde 500.
        if (usuario.senha === undefined) {
            throw new Error('A senha é obrigatória para salvar o usuário.')
        }

        await this.prisma.usuario
            .create({
                data: {
                    id: usuario.id.valor,
                    nomeCompleto: usuario.nomeCompleto,
                    email: usuario.email,
                    senha: usuario.senha,
                    permissao: usuario.permissao,
                    atualizadoEm: null,
                    deletadoEm: usuario.deletadoEm
                }
            })
            .catch(converterErroGravacao)
    }

    async atualizar(usuario: Usuario): Promise<void> {
        await this.prisma.usuario
            .update({
                where: { id: usuario.id.valor },
                data: {
                    nomeCompleto: usuario.nomeCompleto,
                    email: usuario.email,
                    permissao: usuario.permissao,
                    deletadoEm: usuario.deletadoEm,
                    ...(usuario.senha !== undefined && { senha: usuario.senha })
                }
            })
            .catch(converterErroGravacao)
    }

    async buscarPorEmail(email: string): Promise<Usuario | null> {
        const usuario = await this.prisma.usuario.findUnique({ where: { email } })
        return usuario ? Usuario.criar(usuario) : null
    }

    async buscarPorId(id: string): Promise<Usuario | null> {
        const usuario = await this.prisma.usuario.findUnique({ where: { id } })
        return usuario ? Usuario.criar(usuario) : null
    }

    async listar({ limite, cursor }: ListarUsuariosEntrada): Promise<ListarUsuariosSaida> {
        const registros = await this.prisma.usuario.findMany({
            where: {
                deletadoEm: null,
                ...(cursor && {
                    OR: [{ criadoEm: { gt: cursor.criadoEm } }, { criadoEm: cursor.criadoEm, id: { gt: cursor.id } }]
                })
            },
            select: { id: true, nomeCompleto: true, email: true, permissao: true, criadoEm: true },
            orderBy: [{ criadoEm: 'asc' }, { id: 'asc' }],
            take: limite + 1
        })

        const pagina = registros.slice(0, limite)
        const ultimo = pagina.at(-1)

        return {
            usuarios: pagina.map((registro) => Usuario.criar(registro)),
            proximoCursor: registros.length > limite && ultimo ? { criadoEm: ultimo.criadoEm, id: ultimo.id } : null
        }
    }
}
