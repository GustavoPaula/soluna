import { tv } from '@/compartilhados/estilos/variantes'

export const estilosMenuSuspenso = tv({
  slots: {
    base: 'relative inline-block',
    gatilho: 'inline-flex items-center gap-2 rounded px-3 py-2 text-texto transition hover:bg-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce',
    menu: 'absolute z-40 mt-2 min-w-47.5 overflow-hidden rounded border border-borda bg-superficie py-1 shadow-padrao',
    seta: 'h-4 w-4 text-texto-suave transition',
    item: 'block w-full px-4 py-2 text-left text-sm text-texto transition hover:bg-suave focus:bg-suave focus:outline-none',
  },
  variants: {
    alinhamento: {
      inicio: { menu: 'left-0' },
      fim: { menu: 'right-0' },
    },
    aberto: {
      true: { seta: 'rotate-180' },
    },
    perigoso: {
      // Ação destrutiva: fundo vermelho cheio no foco, para não ser escolhida por engano.
      true: { item: 'text-perigo hover:bg-perigo hover:text-sobre-perigo focus:bg-perigo focus:text-sobre-perigo' },
    },
  },
  defaultVariants: { alinhamento: 'fim' },
})
