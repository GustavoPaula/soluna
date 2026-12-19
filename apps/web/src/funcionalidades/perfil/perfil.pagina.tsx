import { Alerta, CabecalhoPagina } from '@/compartilhados/componentes'

// Provisória: a F7 traz os dados da conta e a alteração de nome, e-mail e senha.
export default function PaginaPerfil() {
  return (
    <>
      <CabecalhoPagina titulo="Meu perfil" descricao="Seus dados de acesso ao Soluna." />
      <Alerta>Esta página está em construção.</Alerta>
    </>
  )
}
