import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LayoutAutenticacao } from '@/compartilhados/layouts/autenticacao/autenticacao.componente'
import { LayoutPainel } from '@/compartilhados/layouts/painel/painel.componente'
import { RotaAdministrador, RotaProtegida, RotaPublica } from '@/funcionalidades/autenticacao/rotas-sessao.componente'

// Cada página vira um arquivo JS próprio, baixado só quando a rota é aberta. Os layouts e as guardas
// ficam no pacote principal; o Suspense de cada layout mostra "Carregando página..." enquanto isso.
const PaginaLogin = lazy(() => import('@/funcionalidades/autenticacao/login/login.pagina'))
const PaginaInicio = lazy(() => import('@/funcionalidades/inicio/inicio.pagina'))
const PaginaPerfil = lazy(() => import('@/funcionalidades/perfil/perfil.pagina'))
const PaginaUsuarios = lazy(() => import('@/funcionalidades/usuarios/usuarios.pagina'))
const PaginaNaoEncontrada = lazy(() => import('@/funcionalidades/erros/nao-encontrada.pagina'))
// Vitrine dos componentes: só em desenvolvimento; o build de produção não a inclui.
const PaginaVitrine = import.meta.env.DEV ? lazy(() => import('@/funcionalidades/vitrine/vitrine.pagina')) : null

export function Rotas() {
  return (
    <Routes>
      {PaginaVitrine && <Route path="/vitrine" element={<Suspense><PaginaVitrine /></Suspense>} />}

      <Route element={<RotaPublica />}>
        <Route element={<LayoutAutenticacao />}>
          <Route path="/login" element={<PaginaLogin />} />
        </Route>
      </Route>

      <Route element={<RotaProtegida />}>
        <Route element={<LayoutPainel />}>
          <Route index element={<PaginaInicio />} />
          <Route path="/perfil" element={<PaginaPerfil />} />
          <Route element={<RotaAdministrador />}>
            <Route path="/usuarios" element={<PaginaUsuarios />} />
          </Route>
          <Route path="*" element={<PaginaNaoEncontrada />} />
        </Route>
      </Route>
    </Routes>
  )
}
