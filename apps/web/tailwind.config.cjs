const defaultTheme = require('tailwindcss/defaultTheme')

/** Cor ligada a uma variável de src/estilos/tema.css, aceitando opacidade (ex.: bg-primaria/50). */
const cor = (nome) => `rgb(var(--cor-${nome}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // Só tema claro por enquanto. 'class' (e nenhuma classe dark aplicada) impede que as classes dark: da demonstração sigam o sistema.
  darkMode: 'class',
  theme: {
    fontFamily: {
      satoshi: ['Satoshi', ...defaultTheme.fontFamily.sans],
    },
    // Só tokens semânticos: os valores ficam em tema.css.
    colors: {
      current: 'currentColor',
      transparent: 'transparent',
      white: 'white',
      primaria: cor('primaria'),
      secundaria: cor('secundaria'),
      destaque: cor('destaque'),
      suave: cor('suave'),
      realce: cor('realce'),
      'sobre-primaria': cor('sobre-primaria'),
      'sobre-primaria-suave': cor('sobre-primaria-suave'),
      'sobre-destaque': cor('sobre-destaque'),
      'sobre-suave': cor('sobre-suave'),
      'sobre-perigo': cor('sobre-perigo'),
      fundo: cor('fundo'),
      superficie: cor('superficie'),
      borda: cor('borda'),
      texto: cor('texto'),
      'texto-suave': cor('texto-suave'),
      sucesso: cor('sucesso'),
      alerta: cor('alerta'),
      perigo: cor('perigo'),
      informacao: cor('informacao'),
    },
    screens: {
      '2xsm': '375px',
      xsm: '425px',
      ...defaultTheme.screens,
      '3xl': '2000px',
    },
    extend: {
      fontSize: {
        'titulo-lg': ['28px', '35px'],
        'titulo-md': ['24px', '30px'],
        'titulo-sm': ['20px', '26px'],
      },
      spacing: {
        4.5: '1.125rem',
        7.5: '1.875rem',
        11.5: '2.875rem',
        12.5: '3.125rem',
        45: '11.25rem',
        47.5: '11.875rem',
        90: '22.5rem',
        100: '25rem',
      },
      // max-w e min-w não usam a escala de spacing no Tailwind 3.
      maxWidth: {
        2.5: '0.625rem',
        3: '0.75rem',
        4: '1rem',
        45: '11.25rem',
      },
      minWidth: {
        47.5: '11.875rem',
      },
      zIndex: {
        1: '1',
      },
      opacity: {
        65: '.65',
      },
      boxShadow: {
        padrao: '0px 8px 13px -3px rgba(0, 0, 0, 0.07)',
        cartao: '0px 1px 3px rgba(0, 0, 0, 0.12)',
      },
    },
  },
  plugins: [],
}
