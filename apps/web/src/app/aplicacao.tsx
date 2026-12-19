import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { ErroApi, login, logout, renovar } from '@/funcionalidades/autenticacao/sessao'
import CardOne from '@/funcionalidades/inicio/demonstracao/CardOne'
import CardTwo from '@/funcionalidades/inicio/demonstracao/CardTwo'
import CardThree from '@/funcionalidades/inicio/demonstracao/CardThree'
import CardFour from '@/funcionalidades/inicio/demonstracao/CardFour'
import ChartOne from '@/funcionalidades/inicio/demonstracao/ChartOne'
import ChartTwo from '@/funcionalidades/inicio/demonstracao/ChartTwo'
import ChartThree from '@/funcionalidades/inicio/demonstracao/ChartThree'
import MapOne from '@/funcionalidades/inicio/demonstracao/MapOne'
import TableOne from '@/funcionalidades/inicio/demonstracao/TableOne'

type Estado = 'carregando' | 'autenticado' | 'desconectado' | 'indisponivel'

function Login({ aoEntrar }: { aoEntrar: () => void }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const navigate = useNavigate()

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await login(email.trim(), senha)
      aoEntrar()
      navigate('/', { replace: true })
    } catch (e) {
      setErro(e instanceof ErroApi && (e.status === 400 || e.status === 401)
        ? 'E-mail ou senha inválidos.' : 'Não foi possível conectar ao servidor. Tente novamente.')
    } finally { setEnviando(false) }
  }

  return <main className="flex min-h-screen items-center justify-center bg-fundo p-4">
    <div className="w-full max-w-4xl overflow-hidden rounded-sm border border-borda bg-superficie shadow-padrao md:grid md:grid-cols-2">
      <div className="hidden flex-col justify-center bg-primaria px-12 py-16 text-sobre-primaria md:flex">
        <span className="mb-6 text-3xl font-bold">Soluna<span className="text-destaque">.</span></span>
        <h1 className="mb-4 text-titulo-lg font-bold">Bem-vindo ao Soluna</h1>
        <p className="leading-relaxed text-sobre-primaria-suave">Acesse sua conta para acompanhar as informações da aplicação.</p>
      </div>
      <div className="p-6 sm:p-12">
        <div className="mb-8"><span className="text-sm font-medium text-realce">SOLUNA</span><h2 className="mt-2 text-titulo-md font-bold text-texto">Entrar na sua conta</h2><p className="mt-2">Informe seus dados para continuar.</p></div>
        <form onSubmit={enviar} className="space-y-5">
          <div><label htmlFor="email" className="mb-2 block font-medium text-texto">E-mail</label><input id="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" className="w-full rounded border border-borda bg-transparent px-4 py-3 text-texto outline-none focus:border-realce" /></div>
          <div><label htmlFor="senha" className="mb-2 block font-medium text-texto">Senha</label><input id="senha" type="password" autoComplete="current-password" required value={senha} onChange={e => setSenha(e.target.value)} placeholder="Digite sua senha" className="w-full rounded border border-borda bg-transparent px-4 py-3 text-texto outline-none focus:border-realce" /></div>
          {erro && <p role="alert" className="rounded border border-perigo bg-superficie p-3 text-sm text-perigo">{erro}</p>}
          <button disabled={enviando} className="w-full rounded bg-destaque p-3 font-semibold text-sobre-destaque transition hover:bg-destaque/90 disabled:opacity-65">{enviando ? 'Entrando...' : 'Entrar'}</button>
        </form>
      </div>
    </div>
  </main>
}

function Dashboard({ aoSair }: { aoSair: () => Promise<void> }) {
  const [saindo, setSaindo] = useState(false)
  const [erro, setErro] = useState('')
  async function sair() {
    setSaindo(true); setErro('')
    try { await aoSair() } catch { setErro('Não foi possível sair. Verifique a conexão e tente novamente.') }
    finally { setSaindo(false) }
  }
  return <div className="min-h-screen lg:flex">
    <aside className="bg-primaria px-6 py-5 text-sobre-primaria lg:min-h-screen lg:w-64 lg:shrink-0">
      <div className="text-2xl font-bold">Soluna<span className="text-destaque">.</span></div>
      <nav aria-label="Menu principal" className="mt-6"><span aria-current="page" className="block rounded bg-secundaria px-4 py-3 font-medium">Dashboard</span></nav>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="flex items-center justify-between gap-4 bg-superficie px-4 py-5 shadow-padrao md:px-8"><span className="font-semibold text-texto">Dashboard</span><button onClick={sair} disabled={saindo} className="rounded border border-borda px-4 py-2 text-sm font-medium text-texto hover:border-realce disabled:opacity-65">{saindo ? 'Saindo...' : 'Sair'}</button></header>
      <main className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
        {erro && <p role="alert" className="mb-4 rounded border border-perigo bg-superficie p-4 text-perigo">{erro}</p>}
        <div className="mb-6 rounded border border-secundaria/30 bg-suave p-4 text-sm text-sobre-suave"><strong>Dados de demonstração.</strong> Os indicadores, gráficos e tabela abaixo são exemplos do TailAdmin e não representam dados do Soluna.</div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-4 2xl:gap-7.5"><CardOne /><CardTwo /><CardThree /><CardFour /></div>
        <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-7.5"><ChartOne /><ChartTwo /><ChartThree /><MapOne /><div className="col-span-12"><TableOne /></div></div>
      </main>
    </div>
  </div>
}

export default function App() {
  const [estado, setEstado] = useState<Estado>('carregando')
  async function restaurar() {
    setEstado('carregando')
    try { await renovar(); setEstado('autenticado') }
    catch (erro) { setEstado(erro instanceof ErroApi && erro.status === 401 ? 'desconectado' : 'indisponivel') }
  }
  useEffect(() => { void restaurar() }, [])
  useEffect(() => {
    if (estado !== 'autenticado') return
    const timer = window.setInterval(() => {
      renovar().catch(erro => { if (erro instanceof ErroApi && erro.status === 401) setEstado('desconectado') })
    }, 14 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [estado])
  async function sair() { await logout(); setEstado('desconectado') }
  if (estado === 'carregando') return <main className="flex min-h-screen items-center justify-center">Carregando...</main>
  if (estado === 'indisponivel') return <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center"><p role="alert">Não foi possível verificar sua sessão. Verifique a conexão com o servidor.</p><button onClick={() => void restaurar()} className="rounded bg-destaque px-5 py-3 font-semibold text-sobre-destaque">Tentar novamente</button></main>
  return <Routes>
    <Route path="/login" element={estado === 'autenticado' ? <Navigate to="/" replace /> : <Login aoEntrar={() => setEstado('autenticado')} />} />
    <Route path="/" element={estado === 'autenticado' ? <Dashboard aoSair={sair} /> : <Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
