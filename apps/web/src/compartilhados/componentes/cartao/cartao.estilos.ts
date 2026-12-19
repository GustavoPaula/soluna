import { tv } from '@/compartilhados/estilos/variantes'

export const estilosCartao = tv({
  slots: {
    base: 'rounded border shadow-cartao',
    cabecalho: 'flex items-center justify-between gap-4 border-b px-6 py-4',
    titulo: 'text-titulo-sm font-semibold',
    corpo: 'p-6',
  },
  variants: {
    variante: {
      padrao: { base: 'border-borda bg-superficie text-texto', cabecalho: 'border-borda', titulo: 'text-texto' },
      // Cards de resumo: Verde Floresta (os 30% institucionais da regra 60-30-10).
      institucional: { base: 'border-primaria bg-primaria text-sobre-primaria', cabecalho: 'border-sobre-primaria/10', titulo: 'text-sobre-primaria' },
    },
  },
  defaultVariants: { variante: 'padrao' },
})
