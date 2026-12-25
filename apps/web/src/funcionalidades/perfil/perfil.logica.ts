import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNotificar } from '@/compartilhados/componentes'
import { aplicarErroApi, erroGeral } from '@/compartilhados/formularios/erros-formulario'
import { validarEmail, validarNomeCompleto, validarSenha } from '@/compartilhados/validacao/regras-dominio'
import { chavesSessao, useSessao } from '@/funcionalidades/autenticacao/sessao.logica'
import { alterarEmail, alterarNome, alterarSenha, rotulosPermissao, type PerfilUsuario } from './perfil.api'

const INFORME_SENHA_ATUAL = 'Informe a senha atual.'

/** Atualiza o perfil guardado na sessão (cabeçalho, menu) com o que o servidor tem agora. */
function useRecarregarPerfil() {
  const clienteConsultas = useQueryClient()
  return () => clienteConsultas.invalidateQueries({ queryKey: chavesSessao.perfil })
}

export function useDadosPerfil() {
  const { usuario } = useSessao()
  // A página só abre dentro da RotaProtegida, com o perfil carregado.
  const perfil = usuario as PerfilUsuario
  return { ...perfil, rotuloPermissao: rotulosPermissao[perfil.permissao] }
}

type DadosNome = { nomeCompleto: string }

export function useFormularioNome(nomeAtual: string) {
  const notificar = useNotificar()
  const recarregarPerfil = useRecarregarPerfil()
  const formulario = useForm<DadosNome>({ values: { nomeCompleto: nomeAtual } })
  const mutacao = useMutation({ mutationFn: alterarNome })

  const enviar = formulario.handleSubmit(async ({ nomeCompleto }) => {
    try {
      await mutacao.mutateAsync(nomeCompleto.trim())
      await recarregarPerfil()
      notificar({ tipo: 'sucesso', mensagem: 'Nome alterado.' })
    } catch (erro) {
      aplicarErroApi(formulario, erro, (codigo) => (codigo.startsWith('NOME_') ? 'nomeCompleto' : undefined))
    }
  })

  return {
    campo: formulario.register('nomeCompleto', { validate: validarNomeCompleto }),
    erro: formulario.formState.errors.nomeCompleto?.message,
    erroGeral: erroGeral(formulario),
    alterado: formulario.formState.isDirty,
    enviando: formulario.formState.isSubmitting,
    enviar,
  }
}

type DadosEmail = { novoEmail: string; senhaAtual: string }

export function useFormularioEmail(emailAtual: string) {
  const notificar = useNotificar()
  const recarregarPerfil = useRecarregarPerfil()
  const formulario = useForm<DadosEmail>({ defaultValues: { novoEmail: '', senhaAtual: '' } })
  const mutacao = useMutation({ mutationFn: alterarEmail })

  const enviar = formulario.handleSubmit(async (dados) => {
    try {
      await mutacao.mutateAsync({ novoEmail: dados.novoEmail.trim(), senhaAtual: dados.senhaAtual })
      await recarregarPerfil()
      formulario.reset()
      notificar({ tipo: 'sucesso', mensagem: 'E-mail alterado. Use o novo e-mail no próximo login.' })
    } catch (erro) {
      aplicarErroApi(formulario, erro, (codigo) => {
        if (codigo === 'SENHA_ATUAL_INCORRETA') return 'senhaAtual'
        if (codigo.startsWith('EMAIL_')) return 'novoEmail'
        return undefined
      })
    }
  })

  return {
    campos: {
      novoEmail: formulario.register('novoEmail', {
        validate: (valor) => {
          if (valor.trim().toLowerCase() === emailAtual.toLowerCase()) return 'O novo e-mail é igual ao atual.'
          return validarEmail(valor)
        },
      }),
      senhaAtual: formulario.register('senhaAtual', { required: INFORME_SENHA_ATUAL }),
    },
    erros: { novoEmail: formulario.formState.errors.novoEmail?.message, senhaAtual: formulario.formState.errors.senhaAtual?.message },
    erroGeral: erroGeral(formulario),
    enviando: formulario.formState.isSubmitting,
    enviar,
  }
}

type DadosSenha = { senhaAtual: string; novaSenha: string; confirmacao: string }

export function useFormularioSenha() {
  const notificar = useNotificar()
  const formulario = useForm<DadosSenha>({ defaultValues: { senhaAtual: '', novaSenha: '', confirmacao: '' } })
  const mutacao = useMutation({ mutationFn: alterarSenha })

  const enviar = formulario.handleSubmit(async ({ senhaAtual, novaSenha }) => {
    try {
      await mutacao.mutateAsync({ senhaAtual, novaSenha })
      formulario.reset()
      notificar({ tipo: 'sucesso', mensagem: 'Senha alterada. As outras sessões foram encerradas.' })
    } catch (erro) {
      aplicarErroApi(formulario, erro, (codigo) => {
        if (codigo === 'SENHA_ATUAL_INCORRETA') return 'senhaAtual'
        if (codigo.startsWith('SENHA_')) return 'novaSenha'
        return undefined
      })
    }
  })

  const { errors } = formulario.formState
  return {
    campos: {
      senhaAtual: formulario.register('senhaAtual', { required: INFORME_SENHA_ATUAL }),
      novaSenha: formulario.register('novaSenha', {
        validate: (valor, dados) => (valor !== '' && valor === dados.senhaAtual ? 'A nova senha deve ser diferente da atual.' : validarSenha(valor)),
      }),
      confirmacao: formulario.register('confirmacao', {
        required: 'Repita a nova senha.',
        validate: (valor, dados) => valor === dados.novaSenha || 'A confirmação é diferente da nova senha.',
      }),
    },
    erros: { senhaAtual: errors.senhaAtual?.message, novaSenha: errors.novaSenha?.message, confirmacao: errors.confirmacao?.message },
    erroGeral: erroGeral(formulario),
    enviando: formulario.formState.isSubmitting,
    enviar,
  }
}
