import { tv } from '@/compartilhados/estilos/variantes'

export const estilosModal = tv({
  slots: {
    fundo: 'fixed inset-0 z-50 flex items-center justify-center bg-primaria/60 p-4',
    painel: 'flex max-h-full w-full flex-col overflow-hidden rounded border border-borda bg-superficie text-texto shadow-padrao focus:outline-none',
    cabecalho: 'flex items-start justify-between gap-4 border-b border-borda px-6 py-4',
    titulo: 'text-titulo-sm font-semibold text-texto',
    descricao: 'mt-1 text-sm text-texto-suave',
    fechar: 'rounded px-2 text-2xl leading-none text-texto-suave hover:bg-suave hover:text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce',
    corpo: 'overflow-y-auto px-6 py-5',
    rodape: 'flex justify-end gap-3 border-t border-borda px-6 py-4',
  },
  variants: {
    tamanho: {
      sm: { painel: 'max-w-md' },
      md: { painel: 'max-w-xl' },
      lg: { painel: 'max-w-3xl' },
    },
  },
  defaultVariants: { tamanho: 'md' },
})
