import type { ReactNode } from 'react'
import { estilosMenuSuspenso } from './menu-suspenso.estilos'
import { useMenuSuspenso } from './menu-suspenso.logica'

export type ItemMenu = {
  rotulo: string
  aoSelecionar: () => void
  perigoso?: boolean
}

type PropsMenuSuspenso = {
  /** Conteúdo do botão que abre o menu (texto, ícone, avatar). */
  gatilho: ReactNode
  /** Nome acessível do botão, quando o gatilho não tem texto. */
  rotuloAcessivel?: string
  itens: readonly ItemMenu[]
  alinhamento?: 'inicio' | 'fim'
  className?: string
}

export function MenuSuspenso({ gatilho, rotuloAcessivel, itens, alinhamento = 'fim', className }: PropsMenuSuspenso) {
  const menu = useMenuSuspenso()
  const s = estilosMenuSuspenso({ alinhamento, aberto: menu.aberto })
  return (
    <div className={s.base({ className })}>
      <button
        ref={menu.refBotao}
        type="button"
        onClick={menu.alternar}
        aria-haspopup="menu"
        aria-expanded={menu.aberto}
        aria-controls={menu.aberto ? menu.idMenu : undefined}
        aria-label={rotuloAcessivel}
        className={s.gatilho()}
      >
        {gatilho}
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={s.seta()}>
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.06l3.71-3.83a.75.75 0 1 1 1.08 1.04l-4.25 4.39a.75.75 0 0 1-1.08 0L5.21 8.27a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
        </svg>
      </button>
      {menu.aberto && (
        <div ref={menu.refMenu} id={menu.idMenu} role="menu" onKeyDown={menu.aoTeclarMenu} className={s.menu()}>
          {itens.map((item) => (
            <button key={item.rotulo} type="button" role="menuitem" tabIndex={-1} onClick={() => menu.selecionar(item.aoSelecionar)} className={estilosMenuSuspenso({ perigoso: item.perigoso }).item()}>
              {item.rotulo}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
