import { tv } from '@/compartilhados/estilos/variantes'

/** Moldura comum a campos de texto e seleções: rótulo, controle, ajuda e erro. */
export const estilosCampo = tv({
  slots: {
    base: 'flex flex-col gap-2',
    rotulo: 'font-medium text-texto',
    envoltorio: 'relative',
    controle:
      'w-full rounded border border-borda-controle bg-superficie px-4 py-3 text-texto outline-none transition placeholder:text-texto-suave focus:border-realce focus-visible:ring-2 focus-visible:ring-realce/30 disabled:cursor-not-allowed disabled:opacity-65',
    ajuda: 'text-sm text-texto-suave',
    erro: 'text-sm text-perigo',
    acao: 'absolute inset-y-0 right-0 flex items-center px-4 text-sm font-medium text-realce hover:underline focus-visible:outline-none focus-visible:underline',
  },
  variants: {
    invalido: {
      true: { controle: 'border-perigo focus:border-perigo focus-visible:ring-perigo/30' },
    },
    comAcao: {
      true: { controle: 'pr-20' },
    },
  },
})
