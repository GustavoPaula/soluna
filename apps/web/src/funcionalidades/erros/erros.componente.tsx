import { Link } from 'react-router-dom'
import { Botao, TelaMensagem } from '@/compartilhados/componentes'
import { estilosBotao } from '@/compartilhados/componentes/botao/botao.estilos'

function VoltarAoInicio() {
  return <Link to="/" className={estilosBotao()}>Voltar ao início</Link>
}

export function TelaNaoEncontrada() {
  return <TelaMensagem codigo="404" titulo="Página não encontrada" descricao="O endereço não existe ou foi alterado." acoes={<VoltarAoInicio />} />
}

export function TelaAcessoNegado() {
  return <TelaMensagem codigo="403" titulo="Acesso negado" descricao="Você não tem permissão para ver esta página. Se precisar dela, fale com um administrador." acoes={<VoltarAoInicio />} />
}

/** Fora dos layouts: aparece quando não foi possível restaurar a sessão. */
export function TelaServidorIndisponivel({ aoTentarNovamente }: { aoTentarNovamente: () => void }) {
  return (
    <TelaMensagem
      telaCheia
      alertar
      titulo="Servidor indisponível"
      descricao="Não foi possível verificar sua sessão. Verifique a conexão com o servidor."
      acoes={<Botao onClick={aoTentarNovamente}>Tentar novamente</Botao>}
    />
  )
}
