import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const raiz = join(import.meta.dirname, '../..')
const tema = readFileSync(join(raiz, 'src/estilos/tema.css'), 'utf8')
const configuracao = createRequire(import.meta.url)(join(raiz, 'tailwind.config.cjs')) as { theme: { colors: Record<string, string> } }

function variaveisDoBloco(seletor: string) {
  const bloco = tema.match(new RegExp(`${seletor.replace('.', '\\.')}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
  return new Set([...bloco.matchAll(/--cor-([a-z-]+):/g)].map((m) => m[1]))
}

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    return statSync(caminho).isDirectory() ? arquivosDe(caminho) : [caminho]
  })
}

describe('Tema', () => {
  test('Deve definir no tema claro e no escuro toda cor usada pelo Tailwind', () => {
    const usadas = Object.values(configuracao.theme.colors).flatMap((valor) => valor.match(/--cor-([a-z-]+)/)?.[1] ?? [])
    expect(usadas.length).toBeGreaterThan(0)
    for (const seletor of [':root', '.dark']) {
      const definidas = variaveisDoBloco(seletor)
      expect(usadas.filter((nome) => !definidas.has(nome)), seletor).toEqual([])
    }
  })

  test('Deve manter as cores em hexadecimal só no tema', () => {
    // A demonstração do TailAdmin (gráficos e logotipos) é removida na F9.
    const comHexadecimal = arquivosDe(join(raiz, 'src'))
      .filter((arquivo) => /\.(tsx?|jsx?|css)$/.test(arquivo) && !arquivo.endsWith('tema.css') && !arquivo.includes('demonstracao'))
      .filter((arquivo) => /#[0-9a-f]{3,8}\b/i.test(readFileSync(arquivo, 'utf8')))
    expect(comHexadecimal).toEqual([])
  })
})
