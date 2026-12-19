import { ErroApi, SEM_CONEXAO } from './erro-api'

const MENSAGEM_GENERICA = 'Não foi possível concluir a operação. Tente novamente.'
const SESSAO_EXPIRADA = 'Sua sessão expirou. Entre novamente.'

/** Textos da interface que substituem a mensagem da API. Os demais códigos usam a mensagem do domínio, já em português. */
const mensagens: Record<string, string> = {
  [SEM_CONEXAO]: 'Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.',
  CREDENCIAIS_INVALIDAS: 'E-mail ou senha inválidos.',
  TOKEN_INVALIDO: SESSAO_EXPIRADA,
  SESSAO_INVALIDA: SESSAO_EXPIRADA,
  ACESSO_NEGADO: 'Você não tem permissão para fazer isso.',
  MUITAS_TENTATIVAS: 'Muitas tentativas. Aguarde um pouco e tente novamente.',
  DADOS_INVALIDOS: 'Alguns dados não estão no formato esperado. Revise e tente novamente.',
  REQUISICAO_INVALIDA: MENSAGEM_GENERICA,
  ERRO_INTERNO: 'Algo deu errado no servidor. Tente novamente em instantes.',
}

/** Códigos de detalhes internos (hashes, datas de sessão, ids): nunca deveriam chegar à tela, então viram a mensagem genérica. */
const codigosTecnicos = new Set([
  'ID_INVALIDO',
  'SENHA_HASH_INVALIDA',
  'REFRESH_TOKEN_HASH_INVALIDO',
  'DATA_CRIACAO_SESSAO_INVALIDA',
  'DATA_EXPIRACAO_SESSAO_INVALIDA',
  'DATA_REVOGACAO_SESSAO_INVALIDA',
  'DATA_DESATIVACAO_INVALIDA',
])

function formatarEspera(segundos: number) {
  if (segundos < 60) return segundos === 1 ? '1 segundo' : `${segundos} segundos`
  const minutos = Math.ceil(segundos / 60)
  return minutos === 1 ? '1 minuto' : `${minutos} minutos`
}

function comPontoFinal(texto: string) {
  return /[.!?]$/.test(texto) ? texto : `${texto}.`
}

/** Texto para mostrar à pessoa a partir de qualquer erro (da API ou inesperado). */
export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof ErroApi)) return MENSAGEM_GENERICA
  if (erro.codigo === 'MUITAS_TENTATIVAS' && erro.tentarEmSegundos) {
    return `Muitas tentativas. Tente novamente em ${formatarEspera(erro.tentarEmSegundos)}.`
  }
  const propria = mensagens[erro.codigo]
  if (propria) return propria
  if (codigosTecnicos.has(erro.codigo) || !erro.message) return MENSAGEM_GENERICA
  return comPontoFinal(erro.message)
}
