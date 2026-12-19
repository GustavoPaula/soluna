import { tv } from '@/compartilhados/estilos/variantes'

export const estilosVitrine = tv({
  slots: {
    pagina: 'mx-auto flex max-w-screen-xl flex-col gap-8 p-6 md:p-10',
    cabecalho: 'flex flex-wrap items-center justify-between gap-4',
    titulo: 'text-titulo-lg font-bold text-texto',
    subtitulo: 'text-texto-suave',
    grade: 'grid gap-6 lg:grid-cols-2',
    linha: 'flex flex-wrap items-center gap-3',
    pilha: 'flex flex-col gap-4',
    numero: 'text-titulo-lg font-bold',
    legenda: 'text-sm text-sobre-primaria-suave',
  },
})
