import { tv } from '@/compartilhados/estilos/variantes'

export const estilosCarregando = tv({
  slots: {
    base: 'inline-flex items-center gap-2 text-texto-suave',
    indicador: 'inline-block animate-spin rounded-full border-2 border-current border-t-transparent',
    rotulo: 'text-sm',
  },
  variants: {
    tamanho: {
      sm: { indicador: 'h-4 w-4' },
      md: { indicador: 'h-6 w-6' },
      lg: { indicador: 'h-10 w-10 border-4' },
    },
    rotuloVisivel: {
      false: { rotulo: 'sr-only' },
    },
  },
  defaultVariants: { tamanho: 'md', rotuloVisivel: false },
})
