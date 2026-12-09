import { prisma } from '@soluna/bd/prisma/client'
import { Usuario, type UsuarioPropriedades } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type { ListarUsuariosEntrada, ListarUsuariosSaida } from '@soluna/modulos/usuarios/provedores/listagem-usuarios'

function permissaoPrisma(permissao: string): 'ADMIN' | 'MEMBRO' {
    if (permissao !== 'ADMIN' && permissao !== 'MEMBRO') {
        throw new Error('A permissão não é válida.')
    }
    return permissao
}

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
                permissao: permissaoPrisma(usuario.permissao),
                atualizadoEm: null,
                deletadoEm: usuario.deletadoEm
            }
        })
    }

    async alterarPropriedades(id: string, propriedades: Partial<UsuarioPropriedades>): Promise<void> {
        const { permissao, senha, ...demaisPropriedades } = propriedades
        await prisma.usuario.update({
            where: { id },
            data: {
                ...demaisPropriedades,
                ...(senha !== undefined && { senha }),
                ...(permissao !== undefined && {
                    permissao: permissaoPrisma(permissao)
                })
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

    async desativarUsuario(id: string, deletadoEm: Date): Promise<void> {
        await prisma.usuario.update({ where: { id }, data: { deletadoEm } })
    }
}
