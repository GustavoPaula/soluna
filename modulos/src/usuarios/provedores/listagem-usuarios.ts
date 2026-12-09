import type { Usuario } from '@/usuarios/modelo/usuario.entidade'

export type CursorUsuarios = {
    criadoEm: Date
    id: string
}

export type ListarUsuariosEntrada = {
    limite: number
    cursor?: CursorUsuarios
}

export type ListarUsuariosSaida = {
    usuarios: Usuario[]
    proximoCursor: CursorUsuarios | null
}
