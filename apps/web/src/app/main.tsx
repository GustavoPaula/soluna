import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import Aplicacao from '@/app/aplicacao'
import '@/estilos/tema.css'
import '@/estilos/global.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter><Aplicacao /></BrowserRouter>,
)
