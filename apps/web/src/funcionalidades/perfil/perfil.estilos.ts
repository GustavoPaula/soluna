import { tv } from '@/compartilhados/estilos/variantes'

export const estilosPerfil = tv({
  slots: {
    grade: 'grid grid-cols-1 gap-6 xl:grid-cols-2',
    dados: 'grid grid-cols-1 gap-4 sm:grid-cols-3',
    rotuloDado: 'text-sm text-texto-suave',
    valorDado: 'mt-1 break-words font-medium text-texto',
    formulario: 'space-y-5',
    explicacao: 'text-sm text-texto-suave',
    rodape: 'flex justify-end',
  },
})
