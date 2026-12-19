import { tv } from '@/compartilhados/estilos/variantes'

export const estilosCabecalhoPagina = tv({
  slots: {
    base: 'mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
    titulo: 'text-titulo-md font-bold text-texto',
    descricao: 'mt-1 text-texto-suave',
    acoes: 'flex flex-wrap gap-3',
  },
})
