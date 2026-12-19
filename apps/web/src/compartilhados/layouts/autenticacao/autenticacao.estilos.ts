import { tv } from '@/compartilhados/estilos/variantes'

export const estilosAutenticacao = tv({
  slots: {
    base: 'flex min-h-screen items-center justify-center bg-fundo p-4',
    cartao: 'w-full max-w-4xl overflow-hidden rounded-sm border border-borda bg-superficie shadow-padrao md:grid md:grid-cols-2',
    painelMarca: 'hidden flex-col justify-center bg-primaria px-12 py-16 text-sobre-primaria md:flex',
    marca: 'mb-6 text-3xl font-bold',
    ponto: 'text-destaque',
    boasVindas: 'mb-4 text-titulo-lg font-bold',
    textoMarca: 'leading-relaxed text-sobre-primaria-suave',
    conteudo: 'p-6 sm:p-12',
  },
})
