// Único ponto da web que importa o domínio: as telas usam as funções abaixo, não as classes.
// O pacote é o compilado (CommonJS) de @soluna/modulos; o Vite o pré-processa (ver vite.config.ts).
import { Email } from '@soluna/modulos/compartilhados/email.ov'
import { NomeCompleto } from '@soluna/modulos/usuarios/modelo/nome-completo.ov'
import { Senha } from '@soluna/modulos/usuarios/modelo/senha.ov'

/** Resultado no formato do `validate` do react-hook-form: `true` ou a mensagem de erro. */
type Validacao = (valor: string) => true | string

function comPonto(mensagem: string) {
  return /[.!?]$/.test(mensagem) ? mensagem : `${mensagem}.`
}

/** Aplica a regra do domínio e devolve a mensagem dele (a mesma que a API daria), com ponto final. */
function validarCom(criar: (valor: string) => unknown): Validacao {
  return (valor) => {
    try {
      criar(valor)
      return true
    } catch (erro) {
      return comPonto(erro instanceof Error ? erro.message : 'Valor inválido')
    }
  }
}

export const validarNomeCompleto = validarCom((valor) => NomeCompleto.criar(valor))
export const validarEmail = validarCom((valor) => Email.criar(valor))
export const validarSenha = validarCom((valor) => Senha.criar(valor))
