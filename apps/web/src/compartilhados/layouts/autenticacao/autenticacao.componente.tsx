import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { LimitePagina } from '@/funcionalidades/erros/erros.componente'
import { Carregando } from '@/compartilhados/componentes'
import { estilosAutenticacao } from './autenticacao.estilos'

/** Layout das telas públicas (login e, no futuro, recuperação de senha): painel da marca à esquerda e a página à direita. */
export function LayoutAutenticacao() {
  const s = estilosAutenticacao()
  return (
    <main className={s.base()}>
      <div className={s.cartao()}>
        <div className={s.painelMarca()}>
          <span className={s.marca()}>Soluna<span className={s.ponto()}>.</span></span>
          <p className={s.boasVindas()}>Boas-vindas ao Soluna</p>
          <p className={s.textoMarca()}>Acesse sua conta para acompanhar as informações da aplicação.</p>
        </div>
        <div className={s.conteudo()}>
          <LimitePagina>
            <Suspense fallback={<Carregando rotulo="Carregando página..." tamanho="lg" className="flex justify-center py-16" />}>
              <Outlet />
            </Suspense>
          </LimitePagina>
        </div>
      </div>
    </main>
  )
}
