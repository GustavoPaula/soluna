import { tv } from '@/compartilhados/estilos/variantes'

export const estilosAlerta = tv({
  slots: {
    base: 'flex flex-col gap-1 rounded border border-l-4 p-4 text-sm text-texto',
    titulo: 'font-semibold',
  },
  variants: {
    tipo: {
      sucesso: { base: 'border-sucesso/30 border-l-sucesso bg-sucesso/10', titulo: 'text-sucesso' },
      alerta: { base: 'border-alerta/30 border-l-alerta bg-alerta/10', titulo: 'text-alerta' },
      perigo: { base: 'border-perigo/30 border-l-perigo bg-perigo/10', titulo: 'text-perigo' },
      informacao: { base: 'border-informacao/30 border-l-informacao bg-informacao/10', titulo: 'text-informacao' },
    },
  },
  defaultVariants: { tipo: 'informacao' },
})
