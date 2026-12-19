import { tv, type VariantProps } from '@/compartilhados/estilos/variantes'

export const estilosBotao = tv({
  base: 'inline-flex items-center justify-center gap-2 rounded font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce focus-visible:ring-offset-2 focus-visible:ring-offset-fundo disabled:cursor-not-allowed disabled:opacity-65',
  variants: {
    variante: {
      // Kiwi só como fundo, com texto Floresta (contraste 7,4:1).
      primario: 'bg-destaque font-semibold text-sobre-destaque hover:bg-destaque/90',
      secundario: 'border border-borda bg-superficie text-texto hover:border-realce',
      perigo: 'bg-perigo font-semibold text-sobre-perigo hover:bg-perigo/90',
      fantasma: 'text-realce hover:bg-suave',
    },
    tamanho: {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2.5',
      lg: 'px-5 py-3',
    },
    larguraTotal: {
      true: 'w-full',
    },
  },
  defaultVariants: { variante: 'primario', tamanho: 'md' },
})

export type VariantesBotao = VariantProps<typeof estilosBotao>
