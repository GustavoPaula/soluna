import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { mensagemDeErro } from '@/compartilhados/api/mensagens-erro'
import { useSessao } from '../sessao.logica'

// Versão provisória: a F6 passa o formulário para o react-hook-form e volta à página pedida antes do login.
export function useLogin() {
  const { entrar } = useSessao()
  const navegar = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await entrar(email.trim(), senha)
      navegar('/', { replace: true })
    } catch (e) {
      setErro(mensagemDeErro(e))
      setEnviando(false)
    }
  }

  return { email, setEmail, senha, setSenha, erro, enviando, enviar }
}
