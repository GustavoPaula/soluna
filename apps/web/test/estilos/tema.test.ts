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

/** Canais RGB de `--cor-<nome>` no tema claro. */
function cor(nome: string): number[] {
  const canais = tema.match(new RegExp(`--cor-${nome}:\\s*(\\d+) (\\d+) (\\d+)`))
  if (!canais) throw new Error(`Cor não encontrada no tema: ${nome}`)
  return canais.slice(1, 4).map(Number)
}

/** Mistura `frente` com `fundo` como o Tailwind faz com `bg-<cor>/10`. */
function sobrepor(frente: number[], fundo: number[], opacidade: number) {
  return frente.map((canal, i) => canal * opacidade + (fundo[i] ?? 0) * (1 - opacidade))
}

/** Razão de contraste da WCAG 2 entre duas cores RGB. */
function contraste(a: number[], b: number[]) {
  const luminancia = (rgb: number[]) => {
    const [r = 0, g = 0, bl = 0] = rgb.map((canal) => {
      const v = canal / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number]
  return (clara + 0.05) / (escura + 0.05)
}

describe('Tema', () => {
  test('Deve definir no tema toda cor usada pelo Tailwind', () => {
    const usadas = Object.values(configuracao.theme.colors).flatMap((valor) => valor.match(/--cor-([a-z-]+)/)?.[1] ?? [])
    expect(usadas.length).toBeGreaterThan(0)
    const definidas = variaveisDoBloco(':root')
    expect(usadas.filter((nome) => !definidas.has(nome))).toEqual([])
  })

  test('Deve manter as cores em hexadecimal só no tema', () => {
    const comHexadecimal = arquivosDe(join(raiz, 'src'))
      .filter((arquivo) => /\.(tsx?|jsx?|css)$/.test(arquivo) && !arquivo.endsWith('tema.css'))
      .filter((arquivo) => /#[0-9a-f]{3,8}\b/i.test(readFileSync(arquivo, 'utf8')))
    expect(comHexadecimal).toEqual([])
  })

  test('Deve garantir contraste de 4,5:1 para textos sobre os fundos em que aparecem', () => {
    const pares: [texto: string, fundo: string][] = [
      ['texto', 'fundo'],
      ['texto', 'superficie'],
      ['texto-suave', 'fundo'],
      ['texto-suave', 'superficie'],
      ['realce', 'superficie'],
      ['realce', 'fundo'],
      ['realce', 'suave'],
      ['sobre-primaria', 'primaria'],
      ['sobre-primaria-suave', 'primaria'],
      ['sobre-primaria', 'secundaria'],
      ['sobre-destaque', 'destaque'],
      ['sobre-suave', 'suave'],
      ['sobre-perigo', 'perigo'],
      ...['sucesso', 'alerta', 'perigo', 'informacao'].map((situacao): [string, string] => [situacao, 'superficie']),
    ]
    const abaixo = pares.filter(([texto, fundo]) => contraste(cor(texto), cor(fundo)) < 4.5)
    expect(abaixo).toEqual([])
  })

  test('Deve garantir 4,5:1 nos selos e alertas de situação, com o fundo do próprio tom a 10%', () => {
    const abaixo = ['sucesso', 'alerta', 'perigo', 'informacao'].filter((situacao) =>
      [cor('superficie'), cor('fundo')].some((base) => contraste(cor(situacao), sobrepor(cor(situacao), base, 0.1)) < 4.5),
    )
    expect(abaixo).toEqual([])
  })

  test('Deve garantir 3:1 no contorno dos campos sobre o fundo e a superfície', () => {
    expect(contraste(cor('borda-controle'), cor('fundo'))).toBeGreaterThanOrEqual(3)
    expect(contraste(cor('borda-controle'), cor('superficie'))).toBeGreaterThanOrEqual(3)
  })
})
