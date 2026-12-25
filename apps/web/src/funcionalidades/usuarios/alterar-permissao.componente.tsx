import { Alerta, Botao, Modal, Selecao } from '@/compartilhados/componentes'
import { opcoesPermissao } from './cadastro-usuario.logica'
import { useAlterarPermissao } from './alterar-permissao.logica'
import type { UsuarioListado } from './usuarios.api'
import { estilosUsuarios } from './usuarios.estilos'

const ID_FORMULARIO = 'formulario-alterar-permissao'

export function ModalAlterarPermissao({ usuario, aoFechar }: { usuario: UsuarioListado | null; aoFechar: () => void }) {
  const permissao = useAlterarPermissao(usuario, aoFechar)
  const s = estilosUsuarios()
  return (
    <Modal
      aberto={usuario !== null}
      aoFechar={permissao.cancelar}
      titulo="Alterar permissão"
      {...(usuario && { descricao: `${usuario.nomeCompleto} (${usuario.email})` })}
      tamanho="sm"
      rodape={
        <>
          <Botao variante="secundario" onClick={permissao.cancelar}>Cancelar</Botao>
          <Botao type="submit" form={ID_FORMULARIO} carregando={permissao.enviando} disabled={!permissao.alterada}>Salvar</Botao>
        </>
      }
    >
      <form id={ID_FORMULARIO} noValidate onSubmit={permissao.enviar} className={s.formulario()}>
        <Selecao rotulo="Permissão" opcoes={opcoesPermissao} data-foco-inicial {...permissao.campo} />
        {permissao.erroGeral && <Alerta tipo="perigo">{permissao.erroGeral}</Alerta>}
      </form>
    </Modal>
  )
}
