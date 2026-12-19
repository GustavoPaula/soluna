import type { ComponentProps } from 'react'
import { estilosCampo } from './campo.estilos'
import { useIdsCampo, useMostrarSenha } from './campo.logica'
import { MolduraCampo } from './moldura-campo.componente'

type PropsCampo = Omit<ComponentProps<'input'>, 'className'> & {
  rotulo: string
  erro?: string | undefined
  ajuda?: string | undefined
  className?: string
}

/** Campo de texto com rótulo, ajuda e erro. Repassa `ref` e os demais atributos ao `<input>` (compatível com react-hook-form). */
export function Campo({ rotulo, erro, ajuda, id, className, ...props }: PropsCampo) {
  const ids = useIdsCampo({ id, erro, ajuda })
  const s = estilosCampo({ invalido: ids.invalido })
  return (
    <MolduraCampo {...ids} rotulo={rotulo} erro={erro} ajuda={ajuda} className={className}>
      <input id={ids.idCampo} aria-invalid={ids.invalido || undefined} aria-describedby={ids.descritoPor} className={s.controle()} {...props} />
    </MolduraCampo>
  )
}

/** Campo de senha com botão para mostrar e ocultar o que foi digitado. */
export function CampoSenha({ rotulo, erro, ajuda, id, className, ...props }: Omit<PropsCampo, 'type'>) {
  const ids = useIdsCampo({ id, erro, ajuda })
  const senha = useMostrarSenha()
  const s = estilosCampo({ invalido: ids.invalido, comAcao: true })
  return (
    <MolduraCampo {...ids} rotulo={rotulo} erro={erro} ajuda={ajuda} className={className}>
      <div className={s.envoltorio()}>
        <input id={ids.idCampo} type={senha.tipo} aria-invalid={ids.invalido || undefined} aria-describedby={ids.descritoPor} className={s.controle()} {...props} />
        <button type="button" onClick={senha.alternar} aria-controls={ids.idCampo} aria-label={`${senha.rotuloAcao} senha`} className={s.acao()}>
          {senha.rotuloAcao}
        </button>
      </div>
    </MolduraCampo>
  )
}
