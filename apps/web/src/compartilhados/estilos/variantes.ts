import { createTV, extendTailwindMerge, type TWMergeConfig } from 'tailwind-variants/config'

/**
 * Ensina ao combinador de classes os nomes próprios do tailwind.config.
 * Sem isso, `text-titulo-md` seria tratado como cor e descartaria `text-texto` (ou o contrário).
 */
const configuracaoMerge = {
  extend: {
    classGroups: {
      'font-size': [{ text: ['titulo-lg', 'titulo-md', 'titulo-sm'] }],
      shadow: [{ shadow: ['padrao', 'cartao'] }],
    },
  },
} satisfies TWMergeConfig

/** `tv` do projeto: use sempre este nos arquivos `.estilos.ts`. */
export const tv = createTV({ twMergeConfig: configuracaoMerge })

/** Junta classes resolvendo conflitos (a última vence), com as mesmas regras do `tv`. */
export const combinarClasses = extendTailwindMerge(configuracaoMerge)

export type { VariantProps } from 'tailwind-variants/config'
