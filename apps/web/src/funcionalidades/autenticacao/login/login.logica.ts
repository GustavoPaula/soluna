import { useForm } from 'react-hook-form'
import { mensagemDeErro } from '@/compartilhados/api/mensagens-erro'
import { useSessao } from '../sessao.logica'

export type DadosLogin = { email: string; senha: string }

// Validação só para ajudar quem digita; quem decide se as credenciais valem é a API.
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const regrasLogin = {
  email: {
    required: 'Informe o e-mail.',
    pattern: { value: FORMATO_EMAIL, message: 'Informe um e-mail válido, como nome@empresa.com.' },
    setValueAs: (valor: string) => valor.trim(),
  },
  senha: { required: 'Informe a senha.' },
} as const

export function useLogin() {
  const { entrar, motivoEncerramento } = useSessao()
  const formulario = useForm<DadosLogin>({ defaultValues: { email: '', senha: '' } })
  const { errors, isSubmitting } = formulario.formState

  // Depois de entrar, a RotaPublica leva à página pedida antes do login (ou ao início).
  const enviar = formulario.handleSubmit(async ({ email, senha }) => {
    try {
      await entrar(email, senha)
    } catch (erro) {
      formulario.setError('root.servidor', { message: mensagemDeErro(erro) })
      formulario.resetField('senha', { keepError: false })
      formulario.setFocus('senha')
    }
  })

  return {
    campos: {
      email: formulario.register('email', regrasLogin.email),
      senha: formulario.register('senha', regrasLogin.senha),
    },
    erros: { email: errors.email?.message, senha: errors.senha?.message },
    erroEnvio: errors.root?.servidor?.message,
    sessaoExpirada: motivoEncerramento === 'expirada',
    enviando: isSubmitting,
    enviar,
  }
}
