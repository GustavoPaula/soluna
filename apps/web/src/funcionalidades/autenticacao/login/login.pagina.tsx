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
      {login.sessaoExpirada && !login.erroEnvio && (
        <Alerta tipo="alerta" className={s.aviso()}>Sua sessão expirou. Entre novamente para continuar.</Alerta>
      )}
      <form noValidate onSubmit={login.enviar} className={s.formulario()}>
        <Campo rotulo="E-mail" type="email" autoComplete="username" placeholder="seu@email.com" erro={login.erros.email} {...login.campos.email} />
        <CampoSenha rotulo="Senha" autoComplete="current-password" placeholder="Digite sua senha" erro={login.erros.senha} {...login.campos.senha} />
        {login.erroEnvio && <Alerta tipo="perigo">{login.erroEnvio}</Alerta>}
        <Botao type="submit" larguraTotal tamanho="lg" carregando={login.enviando}>
          {login.enviando ? 'Entrando...' : 'Entrar'}
        </Botao>
      </form>
    </>
  )
}
