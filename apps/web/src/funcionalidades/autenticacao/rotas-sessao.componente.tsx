import { Navigate, Outlet } from 'react-router-dom'
import { Carregando } from '@/compartilhados/componentes'
import { TelaAcessoNegado, TelaServidorIndisponivel } from '@/funcionalidades/erros/erros.componente'
import { useSessao } from './sessao.logica'

function TelaVerificando() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-fundo">
      <Carregando rotulo="Verificando sua sessão..." rotuloVisivel tamanho="lg" className="flex-col" />
    </div>
  )
}

/** Telas de quem está logado. Sem sessão, leva ao login. */
export function RotaProtegida() {
  const { estado, tentarNovamente } = useSessao()
  if (estado === 'verificando') return <TelaVerificando />
  if (estado === 'indisponivel') return <TelaServidorIndisponivel aoTentarNovamente={tentarNovamente} />
  if (estado === 'encerrada') return <Navigate to="/login" replace />
  return <Outlet />
}

/** Telas só para quem ainda não entrou (login). Com sessão, leva ao início. */
export function RotaPublica() {
  const { estado, tentarNovamente } = useSessao()
  if (estado === 'verificando') return <TelaVerificando />
  if (estado === 'indisponivel') return <TelaServidorIndisponivel aoTentarNovamente={tentarNovamente} />
  if (estado === 'autenticada') return <Navigate to="/" replace />
  return <Outlet />
}

/** Telas de administração (ADMIN e SUPER), dentro de `RotaProtegida`. Os demais veem "Acesso negado". */
export function RotaAdministrador() {
  const { ehAdministrador } = useSessao()
  return ehAdministrador ? <Outlet /> : <TelaAcessoNegado />
}
