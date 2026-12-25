import { Component, type ErrorInfo, type ReactNode } from 'react'

type PropsLimiteErro = {
  children: ReactNode
  /** O que mostrar no lugar do conteúdo que falhou. `reiniciar` tenta desenhar o conteúdo de novo. */
  aoFalhar: (erro: unknown, reiniciar: () => void) => ReactNode
}

type EstadoLimiteErro = { falhou: boolean; erro: unknown }

/**
 * Segura erros de renderização (e falhas ao baixar uma página carregada sob demanda) para a tela não ficar em branco.
 * Para reiniciar ao trocar de página, passe uma `key` que mude com o endereço.
 */
export class LimiteErro extends Component<PropsLimiteErro, EstadoLimiteErro> {
  override state: EstadoLimiteErro = { falhou: false, erro: null }

  static getDerivedStateFromError(erro: unknown): EstadoLimiteErro {
    return { falhou: true, erro }
  }

  override componentDidCatch(erro: unknown, informacoes: ErrorInfo) {
    // Fica no console do navegador para quem for investigar; a tela mostra só a mensagem amigável.
    console.error('Falha ao desenhar a tela', erro, informacoes.componentStack)
  }

  reiniciar = () => this.setState({ falhou: false, erro: null })

  override render() {
    return this.state.falhou ? this.props.aoFalhar(this.state.erro, this.reiniciar) : this.props.children
  }
}
