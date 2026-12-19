import { lazy, StrictMode, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Aplicacao from '@/app/aplicacao'
import { criarClienteConsultas } from '@/app/cliente-consultas'
import { Provedores } from '@/app/provedores'
import '@/estilos/tema.css'
import '@/estilos/global.css'

// Vitrine dos componentes: só em desenvolvimento; o build de produção não a inclui.
const PaginaVitrine = import.meta.env.DEV ? lazy(() => import('@/funcionalidades/vitrine/vitrine.pagina')) : null

const clienteConsultas = criarClienteConsultas()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Provedores clienteConsultas={clienteConsultas}>
        <Routes>
          {PaginaVitrine && <Route path="/vitrine" element={<Suspense><PaginaVitrine /></Suspense>} />}
          <Route path="*" element={<Aplicacao />} />
        </Routes>
      </Provedores>
    </BrowserRouter>
  </StrictMode>,
)
