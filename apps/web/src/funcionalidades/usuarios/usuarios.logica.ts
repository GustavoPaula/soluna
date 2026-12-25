import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { mensagemDeErro } from '@/compartilhados/api/mensagens-erro'
import { useNotificar } from '@/compartilhados/componentes'
import { useSessao } from '@/funcionalidades/autenticacao/sessao.logica'
import { rotulosPermissao } from '@/funcionalidades/perfil/perfil.api'
import { desativarUsuario, listarUsuarios, type UsuarioListado } from './usuarios.api'

export const chavesUsuarios = {
  todas: ['usuarios'] as const,
  lista: ['usuarios', 'lista'] as const,
}

/** Recarrega a listagem (todas as páginas já abertas) depois de uma alteração. */
export function useRecarregarUsuarios() {
  const clienteConsultas = useQueryClient()
  return () => clienteConsultas.invalidateQueries({ queryKey: chavesUsuarios.todas })
}

/**
 * Ações que a tela oferece para a linha. Como na API, o SUPER não pode ser alterado nem desativado.
 * A tela também não oferece ações sobre a própria conta, para ninguém se rebaixar ou se desativar por engano
 * (a API também impede, com `OPERACAO_NA_PROPRIA_CONTA`; aqui só se evita oferecer uma ação que falharia).
 */
export function podeGerenciar(usuario: UsuarioListado, idUsuarioLogado: string | undefined) {
  return usuario.permissao !== 'SUPER' && usuario.id !== idUsuarioLogado
}

export function useListaUsuarios() {
  const { usuario } = useSessao()
  const consulta = useInfiniteQuery({
    queryKey: chavesUsuarios.lista,
    queryFn: ({ pageParam }) => listarUsuarios(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (pagina) => (pagina.temProximaPagina && pagina.proximoCursor ? pagina.proximoCursor : undefined),
  })

  const usuarios = consulta.data?.pages.flatMap((pagina) => pagina.usuarios) ?? []
  return {
    usuarios: usuarios.map((linha) => ({
      ...linha,
      rotuloPermissao: rotulosPermissao[linha.permissao],
      ehVoce: linha.id === usuario?.id,
      gerenciavel: podeGerenciar(linha, usuario?.id),
    })),
    carregando: consulta.isPending,
    erro: consulta.isError && usuarios.length === 0 ? mensagemDeErro(consulta.error) : undefined,
    erroAoCarregarMais: consulta.isFetchNextPageError ? mensagemDeErro(consulta.error) : undefined,
    temMais: consulta.hasNextPage,
    carregandoMais: consulta.isFetchingNextPage,
    carregarMais: () => void consulta.fetchNextPage(),
    tentarNovamente: () => void consulta.refetch(),
  }
}

export type LinhaUsuario = ReturnType<typeof useListaUsuarios>['usuarios'][number]

export function useDesativacao() {
  const notificar = useNotificar()
  const recarregar = useRecarregarUsuarios()
  const [alvo, setAlvo] = useState<UsuarioListado | null>(null)
  const mutacao = useMutation({ mutationFn: desativarUsuario })

  async function confirmar() {
    if (!alvo) return
    try {
      await mutacao.mutateAsync(alvo.id)
      notificar({ tipo: 'sucesso', mensagem: `Usuário desativado: ${alvo.nomeCompleto}.` })
    } catch (erro) {
      notificar({ tipo: 'perigo', mensagem: `Não foi possível desativar ${alvo.nomeCompleto}. ${mensagemDeErro(erro)}` })
    } finally {
      setAlvo(null)
      await recarregar()
    }
  }

  return {
    alvo,
    pedir: (usuario: UsuarioListado) => setAlvo(usuario),
    cancelar: () => setAlvo(null),
    confirmar: () => void confirmar(),
    confirmando: mutacao.isPending,
  }
}
