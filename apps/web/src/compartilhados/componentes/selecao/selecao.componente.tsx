import type { ComponentProps } from 'react'
import { estilosCampo } from '@/compartilhados/componentes/campo/campo.estilos'
import { useIdsCampo } from '@/compartilhados/componentes/campo/campo.logica'
import { MolduraCampo } from '@/compartilhados/componentes/campo/moldura-campo.componente'

export type OpcaoSelecao = { valor: string; rotulo: string }

type PropsSelecao = Omit<ComponentProps<'select'>, 'className' | 'children'> & {
  rotulo: string
  opcoes: readonly OpcaoSelecao[]
  /** Primeira opção, vazia e não selecionável de novo (ex.: "Selecione"). */
  textoVazio?: string
  erro?: string | undefined
  ajuda?: string | undefined
  className?: string
}

export function Selecao({ rotulo, opcoes, textoVazio, erro, ajuda, id, className, ...props }: PropsSelecao) {
  const ids = useIdsCampo({ id, erro, ajuda })
  const s = estilosCampo({ invalido: ids.invalido })
  return (
    <MolduraCampo {...ids} rotulo={rotulo} erro={erro} ajuda={ajuda} className={className}>
      <select id={ids.idCampo} aria-invalid={ids.invalido || undefined} aria-describedby={ids.descritoPor} className={s.controle()} {...props}>
        {textoVazio !== undefined && <option value="" disabled>{textoVazio}</option>}
        {opcoes.map((opcao) => <option key={opcao.valor} value={opcao.valor}>{opcao.rotulo}</option>)}
      </select>
    </MolduraCampo>
  )
}
