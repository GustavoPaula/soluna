import { tv } from '@/compartilhados/estilos/variantes'

export const estilosTabela = tv({
  slots: {
    envoltorio: 'overflow-x-auto rounded border border-borda bg-superficie',
    tabela: 'w-full border-collapse text-sm',
    legenda: 'sr-only',
    titulo: 'bg-fundo px-4 py-3 font-medium text-texto-suave',
    linha: 'border-t border-borda transition hover:bg-suave/50',
    celula: 'px-4 py-3 text-texto',
    vazio: 'px-4 py-10 text-center text-texto-suave',
  },
  variants: {
    alinhamento: {
      inicio: { titulo: 'text-left', celula: 'text-left' },
      fim: { titulo: 'text-right', celula: 'text-right' },
    },
  },
  defaultVariants: { alinhamento: 'inicio' },
})
