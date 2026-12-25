import { useState } from 'react'
import { useNotificar, type TipoAlerta } from '@/compartilhados/componentes'

export type Exemplo = { id: string; nome: string; email: string; permissao: 'ADMIN' | 'SUPERVISOR' | 'MEMBRO'; ativo: boolean }

const exemplos: Exemplo[] = [
  { id: '1', nome: 'Ana Souza', email: 'ana@exemplo.com', permissao: 'ADMIN', ativo: true },
  { id: '2', nome: 'Bruno Lima', email: 'bruno@exemplo.com', permissao: 'SUPERVISOR', ativo: true },
  { id: '3', nome: 'Carla Dias', email: 'carla@exemplo.com', permissao: 'MEMBRO', ativo: false },
]

/** Estado da vitrine de componentes (só em desenvolvimento). */
export function useVitrine() {
  const notificar = useNotificar()
  const [modalAberto, setModalAberto] = useState(false)
  const [confirmacaoAberta, setConfirmacaoAberta] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  function confirmar() {
    setConfirmando(true)
    window.setTimeout(() => {
      setConfirmando(false)
      setConfirmacaoAberta(false)
      notificar({ mensagem: 'Usuário desativado.' })
    }, 1200)
  }

  return {
    exemplos,
    modal: { aberto: modalAberto, abrir: () => setModalAberto(true), fechar: () => setModalAberto(false) },
    confirmacao: { aberta: confirmacaoAberta, confirmando, abrir: () => setConfirmacaoAberta(true), cancelar: () => setConfirmacaoAberta(false), confirmar },
    notificar: (tipo: TipoAlerta) => notificar({ tipo, mensagem: `Notificação de ${tipo}.` }),
  }
}
