import { prisma } from '@soluna/bd/prisma/client'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@soluna/modulos/usuarios/provedores/listagem-usuarios'

export class UsuarioPrisma implements UsuarioRepositorio {
    async salvar(usuario: Usuario): Promise<void> {
        if (usuario.senha === undefined) {
            throw new Error('A senha é obrigatória para salvar o usuário.')
        }

        await prisma.usuario.create({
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
    }

    async atualizar(usuario: Usuario): Promise<void> {
        await prisma.usuario.update({
            where: { id: usuario.id.valor },
            data: {
                nomeCompleto: usuario.nomeCompleto,
                email: usuario.email,
                permissao: usuario.permissao,
                deletadoEm: usuario.deletadoEm,
                ...(usuario.senha !== undefined && { senha: usuario.senha })
            }
        })
    }

    async buscarPorEmail(email: string): Promise<Usuario | null> {
        const usuario = await prisma.usuario.findUnique({ where: { email } })
        return usuario ? Usuario.criar(usuario) : null
    }

    async buscarPorId(id: string): Promise<Usuario | null> {
        const usuario = await prisma.usuario.findUnique({ where: { id } })
        return usuario ? Usuario.criar(usuario) : null
    }

    async listar({ limite, cursor }: ListarUsuariosEntrada): Promise<ListarUsuariosSaida> {
        const registros = await prisma.usuario.findMany({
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

    async contarAdministradoresAtivos(): Promise<number> {
        return prisma.usuario.count({ where: { permissao: 'ADMIN', deletadoEm: null } })
    }
}
