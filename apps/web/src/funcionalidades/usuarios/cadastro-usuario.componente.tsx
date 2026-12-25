import { Alerta, Botao, Campo, CampoSenha, Modal, Selecao } from '@/compartilhados/componentes'
import { opcoesPermissao, useCadastroUsuario } from './cadastro-usuario.logica'
import { estilosUsuarios } from './usuarios.estilos'

const ID_FORMULARIO = 'formulario-cadastro-usuario'

export function ModalCadastroUsuario({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const cadastro = useCadastroUsuario(aoFechar)
  const s = estilosUsuarios()
  return (
    <Modal
      aberto={aberto}
      aoFechar={cadastro.cancelar}
      titulo="Novo usuário"
      descricao="A pessoa entra com este e-mail e esta senha e pode trocar a senha depois, em Meu perfil."
      rodape={
        <>
          <Botao variante="secundario" onClick={cadastro.cancelar}>Cancelar</Botao>
          <Botao type="submit" form={ID_FORMULARIO} carregando={cadastro.enviando}>Cadastrar</Botao>
        </>
      }
    >
      <form id={ID_FORMULARIO} noValidate onSubmit={cadastro.enviar} className={s.formulario()}>
        <Campo rotulo="Nome completo" autoComplete="off" data-foco-inicial erro={cadastro.erros.nomeCompleto} {...cadastro.campos.nomeCompleto} />
        <Campo rotulo="E-mail" type="email" autoComplete="off" erro={cadastro.erros.email} {...cadastro.campos.email} />
        <CampoSenha rotulo="Senha inicial" autoComplete="new-password" ajuda="De 6 a 50 caracteres, sem espaços." erro={cadastro.erros.senha} {...cadastro.campos.senha} />
        <Selecao rotulo="Permissão" opcoes={opcoesPermissao} ajuda="Administradores gerenciam usuários." erro={cadastro.erros.permissao} {...cadastro.campos.permissao} />
        {cadastro.erroGeral && <Alerta tipo="perigo">{cadastro.erroGeral}</Alerta>}
      </form>
    </Modal>
  )
}
