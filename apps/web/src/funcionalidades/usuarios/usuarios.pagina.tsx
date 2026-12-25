import { useState } from 'react'
import { Alerta, Botao, CabecalhoPagina, Carregando, Cartao, Confirmacao, MenuSuspenso, Selo, Tabela, type ColunaTabela } from '@/compartilhados/componentes'
import { ModalAlterarPermissao } from './alterar-permissao.componente'
import { ModalCadastroUsuario } from './cadastro-usuario.componente'
import type { UsuarioListado } from './usuarios.api'
import { estilosUsuarios } from './usuarios.estilos'
import { useDesativacao, useListaUsuarios, type LinhaUsuario } from './usuarios.logica'

const s = estilosUsuarios()
const tomPermissao = { ADMIN: 'marca', SUPERVISOR: 'informacao', MEMBRO: 'neutro' } as const

export default function PaginaUsuarios() {
  const lista = useListaUsuarios()
  const desativacao = useDesativacao()
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [alvoPermissao, setAlvoPermissao] = useState<UsuarioListado | null>(null)

  const colunas: ColunaTabela<LinhaUsuario>[] = [
    {
      chave: 'nome',
      titulo: 'Nome',
      celula: (u) => (
        <>
          <span className={s.nome()}>{u.nomeCompleto}</span>
          {u.ehVoce && <Selo tom="marca" className={s.voce()}>Você</Selo>}
        </>
      ),
    },
    { chave: 'email', titulo: 'E-mail', celula: (u) => u.email },
    { chave: 'permissao', titulo: 'Permissão', celula: (u) => <Selo tom={tomPermissao[u.permissao]}>{u.rotuloPermissao}</Selo> },
    {
      chave: 'acoes',
      titulo: 'Ações',
      alinhamento: 'fim',
      celula: (u) =>
        u.gerenciavel ? (
          <MenuSuspenso
            gatilho="Ações"
            rotuloAcessivel={`Ações para ${u.nomeCompleto}`}
            itens={[
              { rotulo: 'Alterar permissão', aoSelecionar: () => setAlvoPermissao(u) },
              { rotulo: 'Desativar', aoSelecionar: () => desativacao.pedir(u), perigoso: true },
            ]}
          />
        ) : (
          <span className={s.semAcoes()}>{u.ehVoce ? 'Sua conta' : 'Protegido'}</span>
        ),
    },
  ]

  return (
    <>
      <CabecalhoPagina
        titulo="Usuários"
        descricao="Quem tem acesso ao Soluna e com qual permissão."
        acoes={<Botao onClick={() => setCadastroAberto(true)}>Novo usuário</Botao>}
      />
      <Cartao>
        {lista.carregando ? (
          <div className={s.estado()}><Carregando rotulo="Carregando usuários..." rotuloVisivel /></div>
        ) : lista.erro ? (
          <div className={s.estado()}>
            <Alerta tipo="perigo">{lista.erro}</Alerta>
            <Botao variante="secundario" onClick={lista.tentarNovamente}>Tentar novamente</Botao>
          </div>
        ) : (
          <>
            <Tabela legenda="Usuários ativos" colunas={colunas} linhas={lista.usuarios} chaveLinha={(u) => u.id} textoVazio="Nenhum usuário encontrado." />
            {(lista.temMais || lista.erroAoCarregarMais) && (
              <div className={s.rodapeLista()}>
                {lista.erroAoCarregarMais && <Alerta tipo="perigo">{lista.erroAoCarregarMais}</Alerta>}
                <Botao variante="secundario" onClick={lista.carregarMais} carregando={lista.carregandoMais}>Carregar mais</Botao>
              </div>
            )}
          </>
        )}
      </Cartao>

      <ModalCadastroUsuario aberto={cadastroAberto} aoFechar={() => setCadastroAberto(false)} />
      <ModalAlterarPermissao usuario={alvoPermissao} aoFechar={() => setAlvoPermissao(null)} />
      <Confirmacao
        aberto={desativacao.alvo !== null}
        titulo="Desativar usuário"
        mensagem={desativacao.alvo ? `${desativacao.alvo.nomeCompleto} não vai mais conseguir entrar, e as sessões abertas dessa pessoa serão encerradas. A aplicação ainda não tem como reativar um usuário.` : ''}
        textoConfirmar="Desativar"
        perigosa
        confirmando={desativacao.confirmando}
        aoConfirmar={desativacao.confirmar}
        aoCancelar={desativacao.cancelar}
      />
    </>
  )
}
