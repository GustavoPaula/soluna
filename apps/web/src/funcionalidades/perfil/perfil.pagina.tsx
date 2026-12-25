import { Alerta, Botao, CabecalhoPagina, Campo, CampoSenha, Cartao, Selo } from '@/compartilhados/componentes'
import { estilosPerfil } from './perfil.estilos'
import { useDadosPerfil, useFormularioEmail, useFormularioNome, useFormularioSenha } from './perfil.logica'

const s = estilosPerfil()

function DadosConta() {
  const perfil = useDadosPerfil()
  return (
    <Cartao titulo="Dados da conta" className="xl:col-span-2">
      <dl className={s.dados()}>
        <div>
          <dt className={s.rotuloDado()}>Nome</dt>
          <dd className={s.valorDado()}>{perfil.nomeCompleto}</dd>
        </div>
        <div>
          <dt className={s.rotuloDado()}>E-mail</dt>
          <dd className={s.valorDado()}>{perfil.email}</dd>
        </div>
        <div>
          <dt className={s.rotuloDado()}>Permissão</dt>
          <dd className={s.valorDado()}><Selo tom="marca">{perfil.rotuloPermissao}</Selo></dd>
        </div>
      </dl>
    </Cartao>
  )
}

function FormularioNome({ nomeAtual }: { nomeAtual: string }) {
  const nome = useFormularioNome(nomeAtual)
  return (
    <Cartao titulo="Alterar nome">
      <form noValidate onSubmit={nome.enviar} className={s.formulario()}>
        <Campo rotulo="Nome completo" autoComplete="name" erro={nome.erro} {...nome.campo} />
        {nome.erroGeral && <Alerta tipo="perigo">{nome.erroGeral}</Alerta>}
        <div className={s.rodape()}>
          <Botao type="submit" carregando={nome.enviando} disabled={!nome.alterado}>Salvar nome</Botao>
        </div>
      </form>
    </Cartao>
  )
}

function FormularioEmail({ emailAtual }: { emailAtual: string }) {
  const email = useFormularioEmail(emailAtual)
  return (
    <Cartao titulo="Alterar e-mail">
      <form noValidate onSubmit={email.enviar} className={s.formulario()}>
        <p className={s.explicacao()}>O novo e-mail passa a ser o usado para entrar. Confirme com a sua senha atual.</p>
        <Campo rotulo="Novo e-mail" type="email" autoComplete="email" erro={email.erros.novoEmail} {...email.campos.novoEmail} />
        <CampoSenha rotulo="Senha atual" autoComplete="current-password" erro={email.erros.senhaAtual} {...email.campos.senhaAtual} />
        {email.erroGeral && <Alerta tipo="perigo">{email.erroGeral}</Alerta>}
        <div className={s.rodape()}>
          <Botao type="submit" carregando={email.enviando}>Salvar e-mail</Botao>
        </div>
      </form>
    </Cartao>
  )
}

function FormularioSenha() {
  const senha = useFormularioSenha()
  return (
    <Cartao titulo="Alterar senha" className="xl:col-span-2">
      <form noValidate onSubmit={senha.enviar} className={s.formulario()}>
        <Alerta tipo="informacao">Ao alterar a senha, as sessões abertas em outros navegadores e aparelhos serão encerradas. Esta continua ativa.</Alerta>
        <CampoSenha rotulo="Senha atual" autoComplete="current-password" erro={senha.erros.senhaAtual} {...senha.campos.senhaAtual} />
        <CampoSenha rotulo="Nova senha" autoComplete="new-password" ajuda="De 6 a 50 caracteres, sem espaços." erro={senha.erros.novaSenha} {...senha.campos.novaSenha} />
        <CampoSenha rotulo="Confirme a nova senha" autoComplete="new-password" erro={senha.erros.confirmacao} {...senha.campos.confirmacao} />
        {senha.erroGeral && <Alerta tipo="perigo">{senha.erroGeral}</Alerta>}
        <div className={s.rodape()}>
          <Botao type="submit" carregando={senha.enviando}>Salvar senha</Botao>
        </div>
      </form>
    </Cartao>
  )
}

export default function PaginaPerfil() {
  const perfil = useDadosPerfil()
  return (
    <>
      <CabecalhoPagina titulo="Meu perfil" descricao="Seus dados de acesso ao Soluna." />
      <div className={s.grade()}>
        <DadosConta />
        <FormularioNome nomeAtual={perfil.nomeCompleto} />
        <FormularioEmail emailAtual={perfil.email} />
        <FormularioSenha />
      </div>
    </>
  )
}
