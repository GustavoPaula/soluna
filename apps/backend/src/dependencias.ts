import type UsuarioRepositorio from '@soluna/modulos/usuarios/provedores/usuario.repositorio'
import type ProvedorHashSenha from '@soluna/modulos/usuarios/provedores/hash-senha.provedor'
import type SessaoRepositorio from '@soluna/modulos/sessoes/provedores/sessao.repositorio'
import ValidarSessaoCasoDeUso from '@soluna/modulos/sessoes/casos-de-uso/validar-sessao.caso.de.uso'
import ValidarSessaoUsuarioCasoDeUso from '@soluna/modulos/usuarios/casos-de-uso/validar-sessao-usuario.caso.de.uso'
import { AutenticacaoController } from '@/autenticacao/autenticacao.controller'
import { verificarJwt, type VerificacaoJwt } from '@/autenticacao/autenticacao.middleware'
import { UsuarioController } from '@/usuarios/usuario.controller'

/** Implementações das portas do domínio. O servidor usa Prisma e bcrypt; os testes usam versões falsas. */
export type Adaptadores = {
    usuarios: UsuarioRepositorio
    hashSenha: ProvedorHashSenha
    sessoes: SessaoRepositorio
}

export type Dependencias = {
    autenticacaoController: AutenticacaoController
    usuarioController: UsuarioController
    autenticar: VerificacaoJwt
}

/** Único lugar que liga os adaptadores aos controllers, casos de uso e verificações das rotas. */
export function montarDependencias({ usuarios, hashSenha, sessoes }: Adaptadores): Dependencias {
    return {
        autenticacaoController: new AutenticacaoController(usuarios, hashSenha, sessoes),
        usuarioController: new UsuarioController(usuarios, hashSenha, sessoes),
        autenticar: verificarJwt(new ValidarSessaoUsuarioCasoDeUso(usuarios), new ValidarSessaoCasoDeUso(sessoes))
    }
}
