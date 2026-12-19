import { tv, type VariantProps } from '@/compartilhados/estilos/variantes'

export const estilosSelo = tv({
  base: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
  variants: {
    tom: {
      neutro: 'border border-borda bg-fundo text-texto-suave',
      marca: 'bg-suave text-sobre-suave',
      sucesso: 'bg-sucesso/10 text-sucesso',
      alerta: 'bg-alerta/10 text-alerta',
      perigo: 'bg-perigo/10 text-perigo',
      informacao: 'bg-informacao/10 text-informacao',
    },
  },
  defaultVariants: { tom: 'neutro' },
})

export type VariantesSelo = VariantProps<typeof estilosSelo>
