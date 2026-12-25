import { Link } from 'react-router-dom'
import { CabecalhoPagina, Cartao, Icone, Selo } from '@/compartilhados/componentes'
import { estilosInicio } from './inicio.estilos'
import { useInicio } from './inicio.logica'

const s = estilosInicio()

export default function PaginaInicio() {
  const inicio = useInicio()
  return (
    <>
      <CabecalhoPagina titulo={inicio.titulo} descricao={inicio.data} tituloDocumento="Início" />
      <div className={s.grade()}>
        <Cartao variante="institucional" titulo="Boas-vindas ao Soluna" className={s.boasVindas()}>
          <p className={s.textoBoasVindas()}>
            Este é o seu ponto de partida. Por aqui você chega às áreas que a sua permissão libera; os módulos do Soluna vão aparecer
            nos atalhos abaixo e no menu à esquerda conforme forem chegando.
          </p>
        </Cartao>
        <Cartao titulo="Sua conta">
          <dl className={s.conta()}>
            <div>
              <dt className={s.rotuloConta()}>E-mail de acesso</dt>
              <dd className={s.valorConta()}>{inicio.email}</dd>
            </div>
            <div>
              <dt className={s.rotuloConta()}>Permissão</dt>
              <dd><Selo tom="marca">{inicio.rotuloPermissao}</Selo></dd>
            </div>
          </dl>
        </Cartao>
      </div>

      <h2 className={s.tituloSecao()}>Atalhos</h2>
      <ul aria-label="Atalhos" className={s.atalhos()}>
        {inicio.atalhos.map((atalho) => (
          <li key={atalho.caminho}>
            <Link to={atalho.caminho} className={s.atalho()}>
              <span aria-hidden="true" className={s.iconeAtalho()}><Icone nome={atalho.icone} className="h-6 w-6" /></span>
              <span>
                <span className={s.tituloAtalho()}>{atalho.titulo}</span>
                <span className={s.descricaoAtalho()}>{atalho.descricao}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
