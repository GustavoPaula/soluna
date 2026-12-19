import { tv } from '@/compartilhados/estilos/variantes'

export const estilosNotificacoes = tv({
  slots: {
    regiao: 'pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-3 px-4 sm:px-0',
    item: 'pointer-events-auto flex items-start gap-3 rounded border border-l-4 border-borda bg-superficie p-4 text-sm text-texto shadow-padrao',
    mensagem: 'flex-1',
    fechar: 'rounded px-1 text-lg leading-none text-texto-suave hover:text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-realce',
  },
  variants: {
    tipo: {
      sucesso: { item: 'border-l-sucesso' },
      alerta: { item: 'border-l-alerta' },
      perigo: { item: 'border-l-perigo' },
      informacao: { item: 'border-l-informacao' },
    },
  },
})
