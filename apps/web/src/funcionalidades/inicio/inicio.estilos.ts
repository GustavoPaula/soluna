import { tv } from '@/compartilhados/estilos/variantes'

export const estilosInicio = tv({
  slots: {
    grade: 'grid grid-cols-1 gap-6 lg:grid-cols-3',
    boasVindas: 'lg:col-span-2',
    textoBoasVindas: 'leading-relaxed text-sobre-primaria-suave',
    destaqueMarca: 'font-semibold text-sobre-primaria',
    conta: 'space-y-3',
    rotuloConta: 'text-sm text-texto-suave',
    valorConta: 'break-words font-medium text-texto',
    tituloSecao: 'mb-4 mt-8 text-titulo-sm font-semibold text-texto',
    atalhos: 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3',
    atalho: 'group flex h-full items-start gap-4 rounded border border-borda bg-superficie p-5 shadow-cartao transition hover:border-realce focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce',
    iconeAtalho: 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-suave text-realce',
    tituloAtalho: 'block font-semibold text-texto group-hover:text-realce',
    descricaoAtalho: 'mt-1 block text-sm text-texto-suave',
  },
})
