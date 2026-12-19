import type { ReactNode } from 'react'
import { estilosTabela } from './tabela.estilos'

export type ColunaTabela<T> = {
  chave: string
  titulo: string
  celula: (linha: T) => ReactNode
  alinhamento?: 'inicio' | 'fim'
}

type PropsTabela<T> = {
  /** Descrição da tabela para leitores de tela (`<caption>`). */
  legenda: string
  colunas: readonly ColunaTabela<T>[]
  linhas: readonly T[]
  chaveLinha: (linha: T) => string
  textoVazio?: string
  className?: string
}

export function Tabela<T>({ legenda, colunas, linhas, chaveLinha, textoVazio = 'Nenhum registro encontrado.', className }: PropsTabela<T>) {
  const s = estilosTabela()
  return (
    <div className={s.envoltorio({ className })}>
      <table className={s.tabela()}>
        <caption className={s.legenda()}>{legenda}</caption>
        <thead>
          <tr>
            {colunas.map((coluna) => (
              <th key={coluna.chave} scope="col" className={estilosTabela({ alinhamento: coluna.alinhamento }).titulo()}>{coluna.titulo}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.length === 0 ? (
            <tr className={s.linha()}>
              <td colSpan={colunas.length} className={s.vazio()}>{textoVazio}</td>
            </tr>
          ) : (
            linhas.map((linha) => (
              <tr key={chaveLinha(linha)} className={s.linha()}>
                {colunas.map((coluna) => (
                  <td key={coluna.chave} className={estilosTabela({ alinhamento: coluna.alinhamento }).celula()}>{coluna.celula(linha)}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
