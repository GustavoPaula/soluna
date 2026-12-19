import { Alerta, Botao, Campo, CampoSenha, useTituloDocumento } from '@/compartilhados/componentes'
import { estilosLogin } from './login.estilos'
import { useLogin } from './login.logica'

export default function PaginaLogin() {
  useTituloDocumento('Entrar')
  const login = useLogin()
  const s = estilosLogin()
  return (
    <>
      <div className={s.topo()}>
        <span className={s.sobretitulo()}>SOLUNA</span>
        <h1 className={s.titulo()}>Entrar na sua conta</h1>
        <p className={s.descricao()}>Informe seus dados para continuar.</p>
      </div>
      <form onSubmit={login.enviar} className={s.formulario()}>
        <Campo rotulo="E-mail" type="email" autoComplete="username" required value={login.email} onChange={(e) => login.setEmail(e.target.value)} placeholder="seu@email.com" />
        <CampoSenha rotulo="Senha" autoComplete="current-password" required value={login.senha} onChange={(e) => login.setSenha(e.target.value)} placeholder="Digite sua senha" />
        {login.erro && <Alerta tipo="perigo">{login.erro}</Alerta>}
        <Botao type="submit" larguraTotal tamanho="lg" carregando={login.enviando}>
          {login.enviando ? 'Entrando...' : 'Entrar'}
        </Botao>
      </form>
    </>
  )
}
