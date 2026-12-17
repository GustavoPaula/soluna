import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type ProvedorHashSenha from '@soluna/modulos/usuarios/provedores/hash-senha.provedor'
import type SessaoRepositorio from '@soluna/modulos/sessoes/provedores/sessao.repositorio'
import type ProvedorTokenRenovacao from '@soluna/modulos/sessoes/provedores/token-renovacao.provedor'
import AutenticacaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/autenticacao-usuario.caso.de.uso'
import AdicionarUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/adicionar-usuario.caso.de.uso'
import BuscarPerfilUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/buscar-perfil-usuario.caso.de.uso'
import ListarUsuariosCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/listar-usuarios.caso.de.uso'
import AlterarNomeCompletoCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-nome-completo.caso.de.uso'
import AlterarEmailCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-email.caso.de.uso'
import AlterarSenhaCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-senha.caso.de.uso'
import AlterarPermissaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/alterar-permissao-usuario.caso.de.uso'
import DesativarUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/desativar-usuario.caso.de.uso'
import ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import CriarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/criar-sessao.caso.de.uso'
import ValidarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import RenovarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/renovar-sessao.caso.de.uso'
import EncerrarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/encerrar-sessao.caso.de.uso'
import { AutenticacaoController, type OpcoesTokens } from '@/autenticacao/autenticacao.controller'
import { verificarJwt, type VerificacaoJwt } from '@/autenticacao/autenticacao.middleware'
import { UsuarioController } from '@/usuarios/usuario.controller'

/** Implementações das portas do domínio. O servidor usa Prisma e bcrypt; os testes usam versões falsas. */
export type Adaptadores = {
    usuarios: UsuarioRepositorio
    hashSenha: ProvedorHashSenha
    sessoes: SessaoRepositorio
    tokensRenovacao: ProvedorTokenRenovacao
}

export type Dependencias = {
    autenticacaoController: AutenticacaoController
    usuarioController: UsuarioController
    autenticar: VerificacaoJwt
}

/** Único lugar que cria os casos de uso e os liga aos controllers e à verificação de JWT. */
export function montarDependencias({ usuarios, hashSenha, sessoes, tokensRenovacao }: Adaptadores, opcoesTokens: OpcoesTokens): Dependencias {
    const validarUsuario = new ValidarSessaoUsuarioCasoDeUso(usuarios)

    const autenticacaoController = new AutenticacaoController(
        {
            autenticarUsuario: new AutenticacaoUsuarioCasoDeUso(usuarios, hashSenha),
            criarSessao: new CriarSessaoCasoDeUso(sessoes, tokensRenovacao),
            validarUsuario,
            renovarSessao: new RenovarSessaoCasoDeUso(sessoes, tokensRenovacao),
            encerrarSessao: new EncerrarSessaoCasoDeUso(sessoes, tokensRenovacao)
        },
        opcoesTokens
    )

    const usuarioController = new UsuarioController({
        adicionarUsuario: new AdicionarUsuarioCasoDeUso(usuarios, hashSenha),
        buscarPerfil: new BuscarPerfilUsuarioCasoDeUso(usuarios),
        listarUsuarios: new ListarUsuariosCasoDeUso(usuarios),
        alterarNomeCompleto: new AlterarNomeCompletoCasoDeUso(usuarios),
        alterarEmail: new AlterarEmailCasoDeUso(usuarios, hashSenha),
        alterarSenha: new AlterarSenhaCasoDeUso(usuarios, hashSenha, sessoes),
        alterarPermissao: new AlterarPermissaoUsuarioCasoDeUso(usuarios),
        desativarUsuario: new DesativarUsuarioCasoDeUso(usuarios, sessoes)
    })

    return {
        autenticacaoController,
        usuarioController,
        autenticar: verificarJwt(validarUsuario, new ValidarSessaoCasoDeUso(sessoes))
    }
}
