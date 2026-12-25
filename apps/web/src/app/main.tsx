import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { criarClienteConsultas } from '@/app/cliente-consultas'
import { Provedores } from '@/app/provedores'
import { Rotas } from '@/app/rotas'
import { LimiteAplicacao } from '@/funcionalidades/erros/erros.componente'
import '@/estilos/tema.css'
import '@/estilos/global.css'

const clienteConsultas = criarClienteConsultas()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LimiteAplicacao>
        <Provedores clienteConsultas={clienteConsultas}>
          <Rotas />
        </Provedores>
      </LimiteAplicacao>
    </BrowserRouter>
  </StrictMode>,
)
