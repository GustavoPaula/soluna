import { Suspense } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { LimitePagina } from '@/funcionalidades/erros/erros.componente'
import { Carregando, Icone, MenuSuspenso } from '@/compartilhados/componentes'
import { estilosPainel } from './painel.estilos'
import { useLayoutPainel } from './painel.logica'

const ID_BARRA = 'barra-lateral'

/** Layout das telas de quem está logado: barra lateral com o menu, cabeçalho com o menu da conta e a página ao centro. */
export function LayoutPainel() {
  const painel = useLayoutPainel()
  const s = estilosPainel({ barraAberta: painel.barraAberta })
  return (
    <div className={s.base()}>
      <a href="#conteudo" className={s.pular()}>Pular para o conteúdo</a>
      {painel.barraAberta && <div aria-hidden="true" className={s.fundoEscuro()} onClick={painel.fecharBarra} />}

      <aside id={ID_BARRA} className={s.barra()}>
        <div className={s.topoBarra()}>
          <Link to="/" className={s.marca()} onClick={painel.fecharBarra}>
            Soluna<span className={s.ponto()}>.</span>
          </Link>
          <button type="button" aria-label="Fechar menu" onClick={painel.fecharBarra} className={s.botaoFechar()}>
            <Icone nome="fechar" />
          </button>
        </div>
        <nav aria-label="Menu principal" className={s.navegacao()}>
          <ul className={s.lista()}>
            {painel.itens.map((item) => (
              <li key={item.caminho}>
                <NavLink to={item.caminho} end={item.caminho === '/'} onClick={painel.fecharBarra} className={({ isActive }) => estilosPainel({ ativo: isActive }).link()}>
                  <Icone nome={item.icone} />
                  {item.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className={s.area()}>
        <header className={s.cabecalho()}>
          <button type="button" aria-label="Abrir menu" aria-controls={ID_BARRA} aria-expanded={painel.barraAberta} onClick={painel.abrirBarra} className={s.botaoMenu()}>
            <Icone nome="menu" className="h-6 w-6" />
          </button>
          <Link to="/" className={s.marcaCabecalho()}>
            Soluna<span className={s.pontoCabecalho()}>.</span>
          </Link>
          <div className={s.espaco()} />
          <MenuSuspenso
            gatilho={
              <>
                <span aria-hidden="true" className={s.avatar()}>{painel.iniciaisUsuario}</span>
                <span className={s.nomeUsuario()}>{painel.nomeUsuario}</span>
              </>
            }
            itens={painel.acoesUsuario}
          />
        </header>
        <main id="conteudo" ref={painel.refConteudo} tabIndex={-1} className={s.conteudo()}>
          <LimitePagina>
            <Suspense fallback={<Carregando rotulo="Carregando página..." tamanho="lg" className="flex justify-center py-16" />}>
              <Outlet />
            </Suspense>
          </LimitePagina>
        </main>
      </div>
    </div>
  )
}
