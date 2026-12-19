import { Alerta, CabecalhoPagina } from '@/compartilhados/componentes'
import CardOne from './demonstracao/CardOne'
import CardTwo from './demonstracao/CardTwo'
import CardThree from './demonstracao/CardThree'
import CardFour from './demonstracao/CardFour'
import ChartOne from './demonstracao/ChartOne'
import ChartTwo from './demonstracao/ChartTwo'
import ChartThree from './demonstracao/ChartThree'
import MapOne from './demonstracao/MapOne'
import TableOne from './demonstracao/TableOne'

// Provisória: a F9 troca a demonstração do TailAdmin pela página inicial do Soluna.
export default function PaginaInicio() {
  return (
    <>
      <CabecalhoPagina titulo="Início" />
      <Alerta titulo="Dados de demonstração." className="mb-6">Os indicadores, gráficos e tabela abaixo são exemplos do TailAdmin e não representam dados do Soluna.</Alerta>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-4 2xl:gap-7.5"><CardOne /><CardTwo /><CardThree /><CardFour /></div>
      <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-7.5"><ChartOne /><ChartTwo /><ChartThree /><MapOne /><div className="col-span-12"><TableOne /></div></div>
    </>
  )
}
