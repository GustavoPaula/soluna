import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Botao, LimiteErro, TelaMensagem } from '@/compartilhados/componentes'
import { estilosBotao } from '@/compartilhados/componentes/botao/botao.estilos'
import { ehFalhaAoCarregarPagina, recarregarPagina, useServidorIndisponivel } from './erros.logica'

function VoltarAoInicio({ variante = 'primario' }: { variante?: 'primario' | 'secundario' }) {
  return <Link to="/" className={estilosBotao({ variante })}>Voltar ao início</Link>
}

export function TelaNaoEncontrada() {
  return <TelaMensagem codigo="404" titulo="Página não encontrada" descricao="O endereço não existe ou foi alterado." acoes={<VoltarAoInicio />} />
}

export function TelaAcessoNegado() {
  return <TelaMensagem codigo="403" titulo="Acesso negado" descricao="Você não tem permissão para ver esta página. Se precisar dela, fale com um administrador." acoes={<VoltarAoInicio />} />
}

/** Fora dos layouts: aparece quando não foi possível restaurar a sessão. Usa `GET /saude` para dizer o que houve. */
export function TelaServidorIndisponivel({ aoTentarNovamente }: { aoTentarNovamente: () => void }) {
  const servidor = useServidorIndisponivel(aoTentarNovamente)
  return (
    <TelaMensagem
      telaCheia
      alertar
      titulo="Servidor indisponível"
      descricao={servidor.tentandoSozinha ? `${servidor.descricao} A página verifica de novo a cada 10 segundos.` : servidor.descricao}
      acoes={<Botao onClick={aoTentarNovamente}>Tentar novamente</Botao>}
    />
  )
}

type PropsTelaFalha = {
  erro: unknown
  reiniciar: () => void
  /** Fora dos layouts (a aplicação inteira falhou): só oferece recarregar. */
  telaCheia?: boolean
}

/** Erro inesperado ao desenhar uma tela, ou falha ao baixar o arquivo da página. */
export function TelaFalhaInesperada({ erro, reiniciar, telaCheia = false }: PropsTelaFalha) {
  if (ehFalhaAoCarregarPagina(erro)) {
    return (
      <TelaMensagem
        telaCheia={telaCheia}
        alertar
        titulo="Não foi possível abrir a página"
        descricao="A aplicação pode ter sido atualizada ou a conexão caiu enquanto a página carregava. Recarregue para continuar."
        acoes={<Botao onClick={recarregarPagina}>Recarregar a página</Botao>}
      />
    )
  }
  return (
    <TelaMensagem
      telaCheia={telaCheia}
      alertar
      titulo="Algo deu errado"
      descricao="Aconteceu um erro inesperado ao mostrar esta tela. Tente de novo; se continuar, recarregue a página."
      acoes={
        telaCheia ? (
          <Botao onClick={recarregarPagina}>Recarregar a página</Botao>
        ) : (
          <>
            <Botao onClick={reiniciar}>Tentar de novo</Botao>
            <VoltarAoInicio variante="secundario" />
          </>
        )
      }
    />
  )
}

/** Envolve a página de um layout: uma falha nela mantém o menu, e trocar de endereço limpa o erro. */
export function LimitePagina({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <LimiteErro key={pathname} aoFalhar={(erro, reiniciar) => <TelaFalhaInesperada erro={erro} reiniciar={reiniciar} />}>
      {children}
    </LimiteErro>
  )
}

/** Último recurso, em volta da aplicação inteira. */
export function LimiteAplicacao({ children }: { children: ReactNode }) {
  return <LimiteErro aoFalhar={(erro, reiniciar) => <TelaFalhaInesperada erro={erro} reiniciar={reiniciar} telaCheia />}>{children}</LimiteErro>
}
