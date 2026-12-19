import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { criarClienteConsultas } from '@/app/cliente-consultas'
import { Provedores } from '@/app/provedores'
import { Rotas } from '@/app/rotas'
import '@/estilos/tema.css'
import '@/estilos/global.css'

const clienteConsultas = criarClienteConsultas()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Provedores clienteConsultas={clienteConsultas}>
        <Rotas />
      </Provedores>
    </BrowserRouter>
  </StrictMode>,
)
