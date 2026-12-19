import { Alerta, CabecalhoPagina } from '@/compartilhados/componentes'

// Provisória: a F8 traz a listagem, o cadastro, a troca de permissão e a desativação.
export default function PaginaUsuarios() {
  return (
    <>
      <CabecalhoPagina titulo="Usuários" descricao="Quem tem acesso ao Soluna e com qual permissão." />
      <Alerta>Esta página está em construção.</Alerta>
    </>
  )
}
