import { z } from 'zod'
import type { CursorUsuarios } from '@soluna/modulos/usuarios/provedores/listagem-usuarios'

const conteudoCursor = z.object({ criadoEm: z.iso.datetime(), id: z.uuid() }).strict()

export function codificarCursor(cursor: CursorUsuarios): string {
    return Buffer.from(JSON.stringify({ criadoEm: cursor.criadoEm.toISOString(), id: cursor.id }), 'utf8').toString('base64url')
}

function decodificarCursor(valor: string): CursorUsuarios | null {
    if (!/^[A-Za-z0-9_-]+$/.test(valor)) return null
    const texto = Buffer.from(valor, 'base64url').toString('utf8')
    if (Buffer.from(texto, 'utf8').toString('base64url') !== valor) return null

    let conteudo: unknown
    try {
        conteudo = JSON.parse(texto)
    } catch {
        return null
    }

    const dados = conteudoCursor.safeParse(conteudo)
    if (!dados.success) return null
    const criadoEm = new Date(dados.data.criadoEm)
    if (!Number.isFinite(criadoEm.getTime()) || criadoEm.toISOString() !== dados.data.criadoEm) return null
    return { criadoEm, id: dados.data.id }
}

export const esquemaCursor = z
    .string()
    .min(1)
    .max(512)
    .transform((valor, contexto) => {
        const cursor = decodificarCursor(valor)
        if (!cursor) {
            contexto.addIssue({ code: 'custom', message: 'Cursor inválido.' })
            return z.NEVER
        }
        return cursor
    })
