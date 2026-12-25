import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { mensagemDeErro } from '@/compartilhados/api/mensagens-erro'
import { useNotificar, type ItemMenu } from '@/compartilhados/componentes'
import { useSessao } from '@/funcionalidades/autenticacao/sessao.logica'
import { itensNavegacao, itensVisiveis } from './itens-navegacao'

/** "Ana Maria Souza" → "AS". */
export function iniciais(nomeCompleto: string) {
  const partes = nomeCompleto.trim().split(/\s+/)
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}

/**
 * Ao trocar de página, leva o foco para a área de conteúdo: quem usa teclado continua a partir dela, e o leitor de
 * tela anuncia a página nova (sem isso, o foco ficaria no link do menu). Não age na primeira página aberta.
 */
function useFocoAoNavegar() {
  const { pathname } = useLocation()
  const refConteudo = useRef<HTMLElement>(null)
  const primeira = useRef(true)
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    refConteudo.current?.focus()
  }, [pathname])
  return refConteudo
}

export function useLayoutPainel() {
  const { usuario, ehAdministrador, sair } = useSessao()
  const notificar = useNotificar()
  const navegar = useNavigate()
  // Barra lateral no celular; em telas grandes ela fica sempre visível.
  const [barraAberta, setBarraAberta] = useState(false)
  const refConteudo = useFocoAoNavegar()

  useEffect(() => {
    if (!barraAberta) return
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setBarraAberta(false)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [barraAberta])

  const acoesUsuario: ItemMenu[] = [
    { rotulo: 'Meu perfil', aoSelecionar: () => navegar('/perfil') },
    {
      rotulo: 'Sair',
      // Ao sair, a sessão fica "encerrada" e a RotaProtegida leva ao login.
      aoSelecionar: () => void sair().catch((erro: unknown) => notificar({ tipo: 'perigo', mensagem: `Não foi possível sair. ${mensagemDeErro(erro)}` })),
    },
  ]

  return {
    nomeUsuario: usuario?.nomeCompleto ?? '',
    iniciaisUsuario: usuario ? iniciais(usuario.nomeCompleto) : '',
    itens: itensVisiveis(itensNavegacao, ehAdministrador),
    acoesUsuario,
    refConteudo,
    barraAberta,
    abrirBarra: () => setBarraAberta(true),
    fecharBarra: () => setBarraAberta(false),
  }
}
