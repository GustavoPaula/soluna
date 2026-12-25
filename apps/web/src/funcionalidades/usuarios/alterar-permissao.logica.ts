import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNotificar } from '@/compartilhados/componentes'
import { aplicarErroApi, erroGeral } from '@/compartilhados/formularios/erros-formulario'
import { rotulosPermissao } from '@/funcionalidades/perfil/perfil.api'
import { alterarPermissao, type PermissaoAtribuivel, type UsuarioListado } from './usuarios.api'
import { useRecarregarUsuarios } from './usuarios.logica'

type DadosPermissao = { permissao: PermissaoAtribuivel }

export function useAlterarPermissao(usuario: UsuarioListado | null, aoConcluir: () => void) {
  const notificar = useNotificar()
  const recarregar = useRecarregarUsuarios()
  const atual: PermissaoAtribuivel = usuario?.permissao === 'SUPERVISOR' ? 'SUPERVISOR' : 'MEMBRO'
  const formulario = useForm<DadosPermissao>({ values: { permissao: atual } })
  const mutacao = useMutation({ mutationFn: (dados: DadosPermissao) => alterarPermissao(usuario?.id ?? '', dados.permissao) })

  const enviar = formulario.handleSubmit(async (dados) => {
    if (!usuario) return
    try {
      await mutacao.mutateAsync(dados)
      await recarregar()
      notificar({ tipo: 'sucesso', mensagem: `Permissão de ${usuario.nomeCompleto} alterada para ${rotulosPermissao[dados.permissao]}.` })
      aoConcluir()
    } catch (erro) {
      // Usuário desativado ou removido por outra pessoa enquanto a tela estava aberta: a lista fica desatualizada.
      void recarregar()
      aplicarErroApi(formulario, erro, () => undefined)
    }
  })

  return {
    campo: formulario.register('permissao'),
    alterada: formulario.formState.isDirty,
    erroGeral: erroGeral(formulario),
    enviando: formulario.formState.isSubmitting,
    enviar,
    cancelar: () => {
      formulario.reset()
      aoConcluir()
    },
  }
}
