import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Carregando } from '@/compartilhados/componentes'
import { TelaAcessoNegado, TelaServidorIndisponivel } from '@/funcionalidades/erros/erros.componente'
import { destinoAposLogin, type EstadoRotaLogin } from './destino-login'
import { useSessao } from './sessao.logica'

function TelaVerificando() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-fundo">
      <Carregando rotulo="Verificando sua sessão..." rotuloVisivel tamanho="lg" className="flex-col" />
    </div>
  )
}

/** Telas de quem está logado. Sem sessão, leva ao login, lembrando a página pedida (exceto quando a pessoa saiu). */
export function RotaProtegida() {
  const { estado, motivoEncerramento, tentarNovamente } = useSessao()
  const local = useLocation()
  if (estado === 'verificando') return <TelaVerificando />
  if (estado === 'indisponivel') return <TelaServidorIndisponivel aoTentarNovamente={tentarNovamente} />
  if (estado === 'encerrada') {
    const estadoLogin: EstadoRotaLogin = motivoEncerramento === 'saida' ? {} : { de: { pathname: local.pathname, search: local.search, hash: local.hash } }
    return <Navigate to="/login" replace state={estadoLogin} />
  }
  return <Outlet />
}

/** Telas só para quem ainda não entrou (login). Com sessão (inclusive logo após entrar), leva à página pedida ou ao início. */
export function RotaPublica() {
  const { estado, tentarNovamente } = useSessao()
  const local = useLocation()
  if (estado === 'verificando') return <TelaVerificando />
  if (estado === 'indisponivel') return <TelaServidorIndisponivel aoTentarNovamente={tentarNovamente} />
  if (estado === 'autenticada') return <Navigate to={destinoAposLogin(local.state)} replace />
  return <Outlet />
}

/** Telas de administração (ADMIN e SUPER), dentro de `RotaProtegida`. Os demais veem "Acesso negado". */
export function RotaAdministrador() {
  const { ehAdministrador } = useSessao()
  return ehAdministrador ? <Outlet /> : <TelaAcessoNegado />
}
