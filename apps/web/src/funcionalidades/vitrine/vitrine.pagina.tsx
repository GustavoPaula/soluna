import { Alerta, Botao, Campo, CampoSenha, Carregando, Cartao, Confirmacao, MenuSuspenso, Modal, Selecao, Selo, Tabela, type ColunaTabela } from '@/compartilhados/componentes'
import { estilosVitrine } from './vitrine.estilos'
import { useVitrine, type Exemplo } from './vitrine.logica'

const tomPermissao = { ADMIN: 'marca', SUPERVISOR: 'informacao', MEMBRO: 'neutro' } as const

const colunas: ColunaTabela<Exemplo>[] = [
  { chave: 'nome', titulo: 'Nome', celula: (u) => u.nome },
  { chave: 'email', titulo: 'E-mail', celula: (u) => u.email },
  { chave: 'permissao', titulo: 'Permissão', celula: (u) => <Selo tom={tomPermissao[u.permissao]}>{u.permissao}</Selo> },
  { chave: 'situacao', titulo: 'Situação', celula: (u) => <Selo tom={u.ativo ? 'sucesso' : 'perigo'}>{u.ativo ? 'Ativo' : 'Desativado'}</Selo> },
]

/** Vitrine dos componentes base, disponível só em desenvolvimento em /vitrine. */
export default function PaginaVitrine() {
  const v = useVitrine()
  const s = estilosVitrine()
  return (
    <main className={s.pagina()}>
      <header className={s.cabecalho()}>
        <div>
          <h1 className={s.titulo()}>Componentes do Soluna</h1>
          <p className={s.subtitulo()}>Vitrine de desenvolvimento.</p>
        </div>
      </header>

      <div className={s.grade()}>
        <Cartao titulo="Botões">
          <div className={s.pilha()}>
            <div className={s.linha()}>
              <Botao>Confirmar</Botao>
              <Botao variante="secundario">Cancelar</Botao>
              <Botao variante="perigo">Desativar</Botao>
              <Botao variante="fantasma">Ver detalhes</Botao>
            </div>
            <div className={s.linha()}>
              <Botao tamanho="sm">Pequeno</Botao>
              <Botao tamanho="lg">Grande</Botao>
              <Botao carregando>Salvando</Botao>
              <Botao disabled>Desabilitado</Botao>
            </div>
          </div>
        </Cartao>

        <Cartao titulo="Selos e carregamento">
          <div className={s.pilha()}>
            <div className={s.linha()}>
              <Selo>Neutro</Selo>
              <Selo tom="marca">Marca</Selo>
              <Selo tom="sucesso">Ativo</Selo>
              <Selo tom="alerta">Pendente</Selo>
              <Selo tom="perigo">Desativado</Selo>
              <Selo tom="informacao">SUPERVISOR</Selo>
            </div>
            <div className={s.linha()}>
              <Carregando tamanho="sm" rotuloVisivel />
              <Carregando tamanho="lg" />
            </div>
          </div>
        </Cartao>

        <Cartao titulo="Alertas">
          <div className={s.pilha()}>
            <Alerta tipo="sucesso" titulo="Tudo certo">Seus dados foram salvos.</Alerta>
            <Alerta tipo="informacao">Alterar a senha encerra as outras sessões.</Alerta>
            <Alerta tipo="alerta">Muitas tentativas. Tente novamente em 1 minuto.</Alerta>
            <Alerta tipo="perigo" titulo="Não foi possível salvar">Verifique a conexão e tente novamente.</Alerta>
          </div>
        </Cartao>

        <Cartao titulo="Formulário">
          <form className={s.pilha()} onSubmit={(e) => e.preventDefault()}>
            <Campo rotulo="Nome completo" placeholder="Como você se chama?" ajuda="Aparece no menu e para outras pessoas." />
            <Campo rotulo="E-mail" type="email" defaultValue="ana@" erro="Informe um e-mail válido." />
            <CampoSenha rotulo="Senha" placeholder="Digite sua senha" />
            <Selecao rotulo="Permissão" textoVazio="Selecione" defaultValue="" opcoes={[{ valor: 'SUPERVISOR', rotulo: 'Supervisor' }, { valor: 'MEMBRO', rotulo: 'Membro' }]} />
            <Botao type="submit" larguraTotal>Salvar</Botao>
          </form>
        </Cartao>

        <Cartao titulo="Cartões de resumo" variante="institucional">
          <p className={s.numero()}>128</p>
          <p className={s.legenda()}>usuários ativos</p>
        </Cartao>

        <Cartao titulo="Modal, confirmação, menu e notificações" acoes={<MenuSuspenso gatilho="Ações" itens={[{ rotulo: 'Editar', aoSelecionar: v.modal.abrir }, { rotulo: 'Desativar', aoSelecionar: v.confirmacao.abrir, perigoso: true }]} />}>
          <div className={s.linha()}>
            <Botao variante="secundario" onClick={v.modal.abrir}>Abrir modal</Botao>
            <Botao variante="perigo" onClick={v.confirmacao.abrir}>Desativar usuário</Botao>
            <Botao variante="fantasma" onClick={() => v.notificar('sucesso')}>Notificar sucesso</Botao>
            <Botao variante="fantasma" onClick={() => v.notificar('perigo')}>Notificar erro</Botao>
          </div>
        </Cartao>
      </div>

      <Tabela legenda="Usuários de exemplo" colunas={colunas} linhas={v.exemplos} chaveLinha={(u) => u.id} />

      <Modal aberto={v.modal.aberto} aoFechar={v.modal.fechar} titulo="Editar usuário" descricao="Altere o nome exibido." rodape={<><Botao variante="secundario" onClick={v.modal.fechar}>Cancelar</Botao><Botao onClick={v.modal.fechar}>Salvar</Botao></>}>
        <Campo rotulo="Nome completo" defaultValue="Ana Souza" />
      </Modal>
      <Confirmacao aberto={v.confirmacao.aberta} confirmando={v.confirmacao.confirmando} titulo="Desativar usuário" mensagem="A pessoa perde o acesso imediatamente e suas sessões são encerradas." textoConfirmar="Desativar" perigosa aoConfirmar={v.confirmacao.confirmar} aoCancelar={v.confirmacao.cancelar} />
    </main>
  )
}
