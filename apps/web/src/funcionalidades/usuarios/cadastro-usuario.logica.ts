import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNotificar } from '@/compartilhados/componentes'
import { aplicarErroApi, erroGeral } from '@/compartilhados/formularios/erros-formulario'
import { validarEmail, validarNomeCompleto, validarSenha } from '@/compartilhados/validacao/regras-dominio'
import { rotulosPermissao } from '@/funcionalidades/perfil/perfil.api'
import { cadastrarUsuario, PERMISSOES_ATRIBUIVEIS, type PermissaoAtribuivel } from './usuarios.api'
import { useRecarregarUsuarios } from './usuarios.logica'

type DadosCadastro = { nomeCompleto: string; email: string; senha: string; permissao: PermissaoAtribuivel }

const VAZIO: DadosCadastro = { nomeCompleto: '', email: '', senha: '', permissao: 'MEMBRO' }

export const opcoesPermissao = PERMISSOES_ATRIBUIVEIS.map((permissao) => ({ valor: permissao, rotulo: rotulosPermissao[permissao] }))

export function useCadastroUsuario(aoConcluir: () => void) {
  const notificar = useNotificar()
  const recarregar = useRecarregarUsuarios()
  const formulario = useForm<DadosCadastro>({ defaultValues: VAZIO })
  const mutacao = useMutation({ mutationFn: cadastrarUsuario })

  const enviar = formulario.handleSubmit(async (dados) => {
    try {
      await mutacao.mutateAsync({ ...dados, nomeCompleto: dados.nomeCompleto.trim(), email: dados.email.trim() })
      await recarregar()
      notificar({ tipo: 'sucesso', mensagem: `Usuário cadastrado: ${dados.nomeCompleto.trim()}.` })
      formulario.reset(VAZIO)
      aoConcluir()
    } catch (erro) {
      aplicarErroApi(formulario, erro, (codigo) => {
        if (codigo.startsWith('NOME_')) return 'nomeCompleto'
        if (codigo.startsWith('EMAIL_')) return 'email'
        if (codigo.startsWith('SENHA_')) return 'senha'
        if (codigo.startsWith('PERMISSAO_')) return 'permissao'
        return undefined
      })
    }
  })

  const { errors } = formulario.formState
  return {
    campos: {
      nomeCompleto: formulario.register('nomeCompleto', { validate: validarNomeCompleto }),
      email: formulario.register('email', { validate: validarEmail }),
      senha: formulario.register('senha', { validate: validarSenha }),
      permissao: formulario.register('permissao', { required: 'Escolha a permissão.' }),
    },
    erros: {
      nomeCompleto: errors.nomeCompleto?.message,
      email: errors.email?.message,
      senha: errors.senha?.message,
      permissao: errors.permissao?.message,
    },
    erroGeral: erroGeral(formulario),
    enviando: formulario.formState.isSubmitting,
    enviar,
    /** Fecha sem salvar e descarta o que foi digitado. */
    cancelar: () => {
      formulario.reset(VAZIO)
      aoConcluir()
    },
  }
}
