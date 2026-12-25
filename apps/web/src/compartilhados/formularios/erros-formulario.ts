import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ErroApi } from '@/compartilhados/api/erro-api'
import { mensagemDeErro } from '@/compartilhados/api/mensagens-erro'

/** Chave do erro geral do formulário (fora de um campo), mostrado num `Alerta`. */
export const ERRO_GERAL = 'root.servidor'

/**
 * Mostra o erro da API no campo a que ele se refere (ex.: `SENHA_ATUAL_INCORRETA` → "Senha atual"), com foco nele;
 * sem campo correspondente, vira o erro geral do formulário.
 */
export function aplicarErroApi<T extends FieldValues>(formulario: UseFormReturn<T>, erro: unknown, campoDoCodigo: (codigo: string) => Path<T> | undefined) {
  const mensagem = mensagemDeErro(erro)
  const campo = erro instanceof ErroApi ? campoDoCodigo(erro.codigo) : undefined
  if (campo) {
    formulario.setError(campo, { type: 'api', message: mensagem }, { shouldFocus: true })
    return
  }
  formulario.setError(ERRO_GERAL as Path<T>, { type: 'api', message: mensagem })
}

/** Lê a mensagem do erro geral definido por `aplicarErroApi`. */
export function erroGeral<T extends FieldValues>(formulario: UseFormReturn<T>) {
  return (formulario.formState.errors.root as { servidor?: { message?: string } } | undefined)?.servidor?.message
}
