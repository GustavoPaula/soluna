import { tv } from '@/compartilhados/estilos/variantes'

export const estilosPainel = tv({
  slots: {
    base: 'min-h-screen bg-fundo lg:flex',
    pular: 'sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-superficie focus:px-4 focus:py-2 focus:text-texto focus:shadow-padrao',
    fundoEscuro: 'fixed inset-0 z-40 bg-texto/50 lg:hidden',
    barra: 'w-64 shrink-0 flex-col bg-primaria text-sobre-primaria lg:sticky lg:top-0 lg:flex lg:h-screen',
    topoBarra: 'flex items-center justify-between px-6 py-5',
    marca: 'text-2xl font-bold text-sobre-primaria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destaque',
    ponto: 'text-destaque',
    botaoFechar: 'rounded p-1 text-sobre-primaria-suave hover:text-sobre-primaria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destaque lg:hidden',
    navegacao: 'mt-2 px-4',
    lista: 'flex flex-col gap-1',
    link: 'flex items-center gap-3 rounded px-4 py-3 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destaque',
    area: 'flex min-w-0 flex-1 flex-col',
    cabecalho: 'sticky top-0 z-30 flex items-center gap-4 bg-superficie px-4 py-3 shadow-padrao md:px-8',
    botaoMenu: 'rounded p-2 text-texto hover:bg-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce lg:hidden',
    marcaCabecalho: 'text-xl font-bold text-primaria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce lg:hidden',
    pontoCabecalho: 'text-secundaria',
    espaco: 'flex-1',
    avatar: 'flex h-9 w-9 items-center justify-center rounded-full bg-secundaria text-sm font-semibold text-sobre-primaria',
    nomeUsuario: 'sr-only text-sm font-medium sm:not-sr-only',
    conteudo: 'mx-auto w-full max-w-screen-2xl flex-1 p-4 focus:outline-none md:p-6 2xl:p-10',
  },
  variants: {
    barraAberta: {
      // No celular, a barra só existe aberta (gaveta por cima do conteúdo); assim não recebe foco fechada.
      true: { barra: 'fixed inset-y-0 left-0 z-50 flex shadow-cartao lg:shadow-none' },
      false: { barra: 'hidden' },
    },
    ativo: {
      true: { link: 'bg-secundaria text-sobre-primaria' },
      false: { link: 'text-sobre-primaria-suave hover:bg-secundaria/60 hover:text-sobre-primaria' },
    },
  },
  defaultVariants: { barraAberta: false, ativo: false },
})
