import type { ComponentProps } from 'react'
import { estilosSelo, type VariantesSelo } from './selo.estilos'

type PropsSelo = ComponentProps<'span'> & VariantesSelo

export function Selo({ tom, className, ...props }: PropsSelo) {
  return <span className={estilosSelo({ tom, className })} {...props} />
}
