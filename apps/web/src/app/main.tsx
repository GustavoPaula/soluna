import { lazy, StrictMode, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Aplicacao from '@/app/aplicacao'
import { ProvedorNotificacoes } from '@/compartilhados/componentes'
import '@/estilos/tema.css'
import '@/estilos/global.css'

// Vitrine dos componentes: só em desenvolvimento; o build de produção não a inclui.
const PaginaVitrine = import.meta.env.DEV ? lazy(() => import('@/funcionalidades/vitrine/vitrine.pagina')) : null

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ProvedorNotificacoes>
        <Routes>
          {PaginaVitrine && <Route path="/vitrine" element={<Suspense><PaginaVitrine /></Suspense>} />}
          <Route path="*" element={<Aplicacao />} />
        </Routes>
      </ProvedorNotificacoes>
    </BrowserRouter>
  </StrictMode>,
)
