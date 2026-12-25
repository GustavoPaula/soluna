import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { aoEncerrarSessao } from '@/compartilhados/api/cliente-http'
import { ErroApi } from '@/compartilhados/api/erro-api'
import { buscarPerfil, type PerfilUsuario, type Permissao } from '@/funcionalidades/perfil/perfil.api'
import * as autenticacao from './autenticacao.api'

/**
 * - `verificando`: restaurando a sessão ou carregando o perfil;
 * - `autenticada`: há sessão e o perfil está carregado;
 * - `encerrada`: sem sessão (nunca entrou, saiu ou a sessão expirou);
 * - `indisponivel`: não foi possível falar com o servidor.
 */
export type EstadoSessao = 'verificando' | 'autenticada' | 'encerrada' | 'indisponivel'

/** Por que a sessão terminou: `saida` (a pessoa saiu) ou `expirada` (o servidor recusou durante o uso). `null` nos demais casos. */
export type MotivoEncerramento = 'saida' | 'expirada' | null

export type Sessao = {
  estado: EstadoSessao
  motivoEncerramento: MotivoEncerramento
  /** Perfil de quem está logado; `null` fora do estado `autenticada`. */
  usuario: PerfilUsuario | null
  ehAdministrador: boolean
  entrar: (email: string, senha: string) => Promise<void>
  sair: () => Promise<void>
  /** Tenta restaurar a sessão de novo (depois de `indisponivel`). */
  tentarNovamente: () => void
}

/** Chaves do TanStack Query ligadas à sessão. */
export const chavesSessao = {
  perfil: ['sessao', 'perfil'] as const,
}

/** ADMIN e SUPER veem as telas de administração; a API continua sendo quem garante a permissão. */
export function ehAdministrador(permissao: Permissao) {
  return permissao === 'ADMIN' || permissao === 'SUPER'
}

export const ContextoSessao = createContext<Sessao | null>(null)

/** Sessão de quem está usando a aplicação. Exige `ProvedorSessao` acima na árvore. */
export function useSessao(): Sessao {
  const sessao = useContext(ContextoSessao)
  if (!sessao) throw new Error('useSessao precisa estar dentro de ProvedorSessao.')
  return sessao
}

type Situacao = 'verificando' | 'ativa' | 'encerrada' | 'indisponivel'

/** Estado da sessão, usado só pelo `ProvedorSessao`. */
export function useEstadoSessao(): Sessao {
  const clienteConsultas = useQueryClient()
  const [situacao, setSituacao] = useState<Situacao>('verificando')
  const [motivoEncerramento, setMotivoEncerramento] = useState<MotivoEncerramento>(null)
  const perfil = useQuery({ queryKey: chavesSessao.perfil, queryFn: buscarPerfil, enabled: situacao === 'ativa', staleTime: 5 * 60 * 1000 })

  const encerrar = useCallback((motivo: Exclude<MotivoEncerramento, null>) => {
    clienteConsultas.clear()
    setMotivoEncerramento(motivo)
    setSituacao('encerrada')
  }, [clienteConsultas])

  const restaurar = useCallback(async () => {
    setSituacao('verificando')
    clienteConsultas.removeQueries({ queryKey: chavesSessao.perfil })
    try {
      await autenticacao.restaurarSessao()
      setSituacao('ativa')
    } catch (erro) {
      setSituacao(erro instanceof ErroApi && erro.status === 401 ? 'encerrada' : 'indisponivel')
    }
  }, [clienteConsultas])

  useEffect(() => {
    void restaurar()
  }, [restaurar])

  // Token recusado durante o uso (sessão revogada, usuário desativado, cookie expirado): volta ao login.
  useEffect(() => aoEncerrarSessao(() => encerrar('expirada')), [encerrar])

  const entrar = useCallback(async (email: string, senha: string) => {
    await autenticacao.entrar(email, senha)
    // Carrega o perfil antes de mudar o estado, para a tela seguinte já ter nome e permissão.
    await clienteConsultas.fetchQuery({ queryKey: chavesSessao.perfil, queryFn: buscarPerfil })
    setMotivoEncerramento(null)
    setSituacao('ativa')
  }, [clienteConsultas])

  const sair = useCallback(async () => {
    await autenticacao.sair()
    encerrar('saida')
  }, [encerrar])

  let estado: EstadoSessao
  if (situacao !== 'ativa') estado = situacao
  else if (perfil.data) estado = 'autenticada'
  // Um 401 no perfil já encerra a sessão pelo aoEncerrarSessao; outros erros significam servidor indisponível.
  else if (perfil.isError) estado = 'indisponivel'
  else estado = 'verificando'

  const usuario = estado === 'autenticada' ? (perfil.data ?? null) : null
  return {
    estado,
    motivoEncerramento: estado === 'encerrada' ? motivoEncerramento : null,
    usuario,
    ehAdministrador: usuario ? ehAdministrador(usuario.permissao) : false,
    entrar,
    sair,
    tentarNovamente: () => void restaurar(),
  }
}
