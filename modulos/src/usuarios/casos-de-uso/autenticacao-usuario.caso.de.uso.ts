import { Email } from '@/compartilhados/email.ov'
import CasoDeUso from '@/compartilhados/caso-de-uso'
import UsuarioRepositorio from '@/usuarios/provedores/usuario.repositorio'
import ProvedorHashSenha from '@/usuarios/provedores/hash-senha.provedor'
import { Usuario } from '@/usuarios/modelo/usuario.entidade'
import { ErroNaoAutenticado } from '@/compartilhados/erros/erro-nao-autenticado'
import Erros from '@/compartilhados/erros/constantes-erros'

export type DadosEntrada = {
    email: string
    senha: string
}

export default class AutenticacaoUsuarioCasoDeUso implements CasoDeUso<DadosEntrada, Usuario> {
    /**
     * Hash usado quando não há senha para comparar (e-mail não cadastrado, usuário sem senha ou desativado).
     * Comparar com ele deixa a resposta com o mesmo tempo, então o tempo não revela quais e-mails existem.
     * É gerado pelo próprio provedor na primeira vez, com o mesmo custo dos hashes reais.
     */
    private hashFicticio: Promise<string> | undefined

    constructor(
        private readonly repositorio: UsuarioRepositorio,
        private readonly hashSenha: ProvedorHashSenha
    ) {}

    async executar(dados: DadosEntrada): Promise<Usuario> {
        const usuario = await this.repositorio.buscarPorEmail(Email.criar(dados.email).valor)
        const hashReal = usuario?.estaAtivo() ? usuario.senha : undefined

        const senhaCorreta = await this.hashSenha.comparar(dados.senha, hashReal ?? (await this.obterHashFicticio()))

        if (!usuario || !hashReal || !senhaCorreta) {
            throw new ErroNaoAutenticado(Erros.CREDENCIAIS_INVALIDAS, 'Credenciais inválidas')
        }

        return usuario.semSenha()
    }

    private obterHashFicticio(): Promise<string> {
        this.hashFicticio ??= this.hashSenha.gerar('senha-ficticia-para-igualar-o-tempo').catch((erro) => {
            this.hashFicticio = undefined
            throw erro
        })
        return this.hashFicticio
    }
}
