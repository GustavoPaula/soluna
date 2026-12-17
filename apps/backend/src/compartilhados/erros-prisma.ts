import { Prisma } from '@soluna/bd/prisma/generated/client'

/** Erro conhecido do Prisma com o código informado (por exemplo, `P2002` ou `P2025`). */
export function ehErroPrisma(erro: unknown, codigo: string): erro is Prisma.PrismaClientKnownRequestError {
    return erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === codigo
}

/**
 * Nome da restrição única violada em um erro `P2002`.
 * Com o adaptador `pg`, o Prisma não preenche `meta.target`; o nome vem em `meta.driverAdapterError.cause.constraint.index`.
 */
export function restricaoUnicaViolada(erro: Prisma.PrismaClientKnownRequestError): string | undefined {
    const causa = (erro.meta?.driverAdapterError as { cause?: { constraint?: { index?: unknown } } } | undefined)?.cause
    const indice = causa?.constraint?.index
    return typeof indice === 'string' ? indice : undefined
}
