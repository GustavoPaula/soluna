import { tv } from '@/compartilhados/estilos/variantes'

export const estilosTelaMensagem = tv({
  slots: {
    base: 'flex flex-col items-center justify-center gap-4 p-6 text-center',
    codigo: 'text-5xl font-bold text-realce',
    titulo: 'text-titulo-md font-bold text-texto',
    descricao: 'max-w-md text-texto-suave',
    acoes: 'mt-2 flex flex-wrap justify-center gap-3',
  },
  variants: {
    telaCheia: {
      true: { base: 'min-h-screen bg-fundo' },
      false: { base: 'min-h-[60vh]' },
    },
  },
  defaultVariants: { telaCheia: false },
})
