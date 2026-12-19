import { Botao } from '@/compartilhados/componentes/botao/botao.componente'
import { Modal } from '@/compartilhados/componentes/modal/modal.componente'

type PropsConfirmacao = {
  aberto: boolean
  titulo: string
  mensagem: string
  textoConfirmar?: string
  textoCancelar?: string
  /** Ação destrutiva (ex.: desativar usuário): botão de confirmação em vermelho. */
  perigosa?: boolean
  /** Enquanto a ação roda: botão de confirmação carregando e cancelamento bloqueado. */
  confirmando?: boolean
  aoConfirmar: () => void
  aoCancelar: () => void
}

/** Pede confirmação antes de uma ação. O foco começa em "Cancelar", a opção segura. */
export function Confirmacao({ aberto, titulo, mensagem, textoConfirmar = 'Confirmar', textoCancelar = 'Cancelar', perigosa = false, confirmando = false, aoConfirmar, aoCancelar }: PropsConfirmacao) {
  const cancelar = () => {
    if (!confirmando) aoCancelar()
  }
  return (
    <Modal
      aberto={aberto}
      aoFechar={cancelar}
      titulo={titulo}
      descricao={mensagem}
      tamanho="sm"
      rodape={
        <>
          <Botao variante="secundario" onClick={cancelar} disabled={confirmando} data-foco-inicial>{textoCancelar}</Botao>
          <Botao variante={perigosa ? 'perigo' : 'primario'} onClick={aoConfirmar} carregando={confirmando}>{textoConfirmar}</Botao>
        </>
      }
    />
  )
}
