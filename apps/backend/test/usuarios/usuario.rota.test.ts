import { randomUUID } from 'node:crypto'
import { describe, expect, test, vi } from 'vitest'
import { Usuario } from '@soluna/modulos/usuarios/modelo/usuario.entidade'
import { construirAppTeste, usuarioTeste as usuario } from '@/test/construir-app-teste'

describe('Rotas de usuário', () => {
    const alvo = Usuario.criar({ nomeCompleto: 'Ana Souza Lima', email: 'ana@example.com', permissao: 'MEMBRO', senha: usuario.senha })

    /** Repositório que devolve o solicitante pelo próprio id e o `alvo` pelos demais. */
    function buscarSolicitanteOuAlvo(solicitante: Usuario) {
        return async (id: string) => (id === solicitante.id.valor ? solicitante : alvo)
    }

    test('Deve permitir que administrador liste usuários sem expor a senha', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        repositorio.listar.mockResolvedValue({ usuarios: [usuario], proximoCursor: null })
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'GET', url: '/usuarios', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(200)
        expect(resposta.json()).toEqual({ usuarios: [usuario.paraJSON()], proximoCursor: null, temProximaPagina: false })
        expect(repositorio.listar).toHaveBeenCalledWith({ limite: 20 })
        await app.close()
    })

    test('Deve retornar o cursor e encaminhar sua posição na próxima página', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        const cursor = { criadoEm: new Date('2026-01-01T00:00:00.000Z'), id: usuario.id.valor }
        repositorio.listar.mockResolvedValueOnce({ usuarios: [usuario], proximoCursor: cursor }).mockResolvedValueOnce({ usuarios: [], proximoCursor: null })
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }
        const primeira = await app.inject({ method: 'GET', url: '/usuarios?limite=1', headers })
        expect(primeira.statusCode).toBe(200)
        expect(primeira.json().temProximaPagina).toBe(true)
        const proxima = await app.inject({ method: 'GET', url: `/usuarios?limite=1&cursor=${primeira.json().proximoCursor}`, headers })
        expect(proxima.json()).toEqual({ usuarios: [], proximoCursor: null, temProximaPagina: false })
        expect(repositorio.listar).toHaveBeenLastCalledWith({ limite: 1, cursor })
        await app.close()
    })

    test('Deve negar a listagem de usuários para membro', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'GET', url: '/usuarios', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.listar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar a listagem de usuários sem autenticação', async () => {
        const { app, repositorio } = await construirAppTeste()
        const resposta = await app.inject({ method: 'GET', url: '/usuarios' })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.listar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar limites fora do intervalo ou que não sejam inteiros', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }
        for (const limite of ['0', '101', '1.5', 'abc', '']) {
            const resposta = await app.inject({ method: 'GET', url: `/usuarios?limite=${limite}`, headers })
            expect(resposta.statusCode).toBe(400)
        }
        expect(repositorio.listar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar cursores malformados ou com dados inválidos', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }
        const cursores = ['***', Buffer.from('não é json').toString('base64url'), Buffer.from(JSON.stringify({ criadoEm: 'inválido', id: usuario.id.valor })).toString('base64url')]
        for (const cursor of cursores) {
            const resposta = await app.inject({ method: 'GET', url: `/usuarios?cursor=${encodeURIComponent(cursor)}`, headers })
            expect(resposta.statusCode).toBe(400)
        }
        expect(repositorio.listar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve impedir cadastro de usuário sem autenticação', async () => {
        const { app, repositorio } = await construirAppTeste()
        const resposta = await app.inject({
            method: 'POST',
            url: '/usuarios',
            payload: { nomeCompleto: 'Maria Silva', email: 'maria@example.com', senha: 'senha123', permissao: 'ADMIN' }
        })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.salvar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve permitir cadastro de membro por administrador ativo e responder o id criado', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValueOnce(administrador)
        repositorio.buscarPorId.mockResolvedValue(administrador)
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorEmail.mockResolvedValue(null)
        const resposta = await app.inject({
            method: 'POST',
            url: '/usuarios',
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { nomeCompleto: 'Maria Silva', email: 'maria@example.com', senha: 'senha123', permissao: 'MEMBRO' }
        })
        expect(resposta.statusCode).toBe(201)
        expect(repositorio.salvar).toHaveBeenCalledWith(expect.objectContaining({ email: usuario.email, permissao: 'MEMBRO' }))
        expect(resposta.json()).toEqual({ id: repositorio.salvar.mock.calls[0]![0].id.valor })
        await app.close()
    })

    test('Deve usar o usuário autenticado ao atualizar o próprio nome', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: '/usuarios/perfil/nome',
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novoNomeCompleto: 'Maria Oliveira' }
        })
        expect(resposta.statusCode).toBe(204)
        expect(repositorio.atualizar).toHaveBeenCalledWith(expect.objectContaining({ id: usuario.id, nomeCompleto: 'Maria Oliveira' }))
        await app.close()
    })

    test('Deve exigir a senha atual no corpo das alterações de senha e de e-mail', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }

        const casos = [
            { url: '/usuarios/perfil/senha', payload: { novaSenha: 'novaSenha123' } },
            { url: '/usuarios/perfil/email', payload: { novoEmail: 'novo@example.com' } }
        ]
        for (const { url, payload } of casos) {
            const resposta = await app.inject({ method: 'PATCH', url, headers, payload })
            expect(resposta.statusCode).toBe(400)
            expect(resposta.json().codigo).toBe('DADOS_INVALIDOS')
        }
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve responder 403 SENHA_ATUAL_INCORRETA sem encerrar a sessão quando a senha atual não conferir', async () => {
        const { app, repositorio, hashSenha } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }
        hashSenha.comparar.mockResolvedValue(false)

        const casos = [
            { url: '/usuarios/perfil/senha', payload: { senhaAtual: 'errada123', novaSenha: 'novaSenha123' } },
            { url: '/usuarios/perfil/email', payload: { senhaAtual: 'errada123', novoEmail: 'novo@example.com' } }
        ]
        for (const { url, payload } of casos) {
            const resposta = await app.inject({ method: 'PATCH', url, headers, payload })
            expect(resposta.statusCode).toBe(403)
            expect(resposta.json().codigo).toBe('SENHA_ATUAL_INCORRETA')
        }
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers })
        expect(perfil.statusCode).toBe(200)
        await app.close()
    })

    test('Deve encerrar as outras sessões e manter a atual ao alterar a senha', async () => {
        const { app, repositorio } = await construirAppTeste()
        const credenciais = { email: usuario.email, senha: 'senha123' }
        const atual = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: credenciais })
        const outra = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: credenciais })

        const resposta = await app.inject({
            method: 'PATCH',
            url: '/usuarios/perfil/senha',
            headers: { authorization: `Bearer ${atual.json().accessToken}` },
            payload: { senhaAtual: 'senha123', novaSenha: 'novaSenha123' }
        })
        expect(resposta.statusCode).toBe(204)
        expect(repositorio.atualizar).toHaveBeenCalledWith(expect.objectContaining({ id: usuario.id }))

        const perfilOutra = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${outra.json().accessToken}` } })
        expect(perfilOutra.statusCode).toBe(401)
        expect(perfilOutra.json().codigo).toBe('SESSAO_INVALIDA')
        const renovacaoOutra = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: outra.cookies[0]!.value } })
        expect(renovacaoOutra.statusCode).toBe(401)

        const renovacaoAtual = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: atual.cookies[0]!.value } })
        expect(renovacaoAtual.statusCode).toBe(200)
        await app.close()
    })

    test('Deve alterar o próprio e-mail pela rota de perfil', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorEmail.mockResolvedValue(null)

        const resposta = await app.inject({
            method: 'PATCH',
            url: '/usuarios/perfil/email',
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { senhaAtual: 'senha123', novoEmail: 'Novo@Example.com' }
        })

        expect(resposta.statusCode).toBe(204)
        expect(repositorio.atualizar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: usuario.id, email: 'novo@example.com' }))
        await app.close()
    })

    test('Deve rejeitar a alteração para um e-mail já cadastrado por outro usuário', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const outro = Usuario.criar({ nomeCompleto: 'Ana Souza Lima', email: 'ana@example.com', permissao: 'MEMBRO' })
        repositorio.buscarPorEmail.mockResolvedValue(outro)

        const resposta = await app.inject({
            method: 'PATCH',
            url: '/usuarios/perfil/email',
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { senhaAtual: 'senha123', novoEmail: 'ana@example.com' }
        })

        expect(resposta.statusCode).toBe(409)
        expect(resposta.json().codigo).toBe('EMAIL_JA_CADASTRADO')
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve responder 404 ao desativar um usuário inexistente', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(async (id: string) => (id === administrador.id.valor ? administrador : null))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })

        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${randomUUID()}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })

        expect(resposta.statusCode).toBe(404)
        expect(resposta.json().codigo).toBe('USUARIO_NAO_ENCONTRADO')
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve responder 204 ao desativar um usuário já desativado, sem alterá-lo de novo', async () => {
        const { app, repositorio, sessoes } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        const desativado = Usuario.criar({ nomeCompleto: 'Ana Souza Lima', email: 'ana@example.com', permissao: 'MEMBRO' }).desativar(new Date('2026-01-01'))
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(async (id: string) => (id === administrador.id.valor ? administrador : desativado))
        const revogarTodas = vi.spyOn(sessoes, 'revogarTodasDoUsuario')
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })

        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${desativado.id.valor}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })

        expect(resposta.statusCode).toBe(204)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        expect(revogarTodas).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve negar operações administrativas quando a permissão tiver sido revogada', async () => {
        const { app, repositorio } = await construirAppTeste()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.clonar({ permissao: 'ADMIN' }))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${usuario.id.valor}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve permitir que administrador ativo desative um usuário', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(buscarSolicitanteOuAlvo(administrador))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${alvo.id.valor}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(204)
        expect(repositorio.atualizar).toHaveBeenCalledWith(expect.objectContaining({ id: alvo.id, deletadoEm: expect.any(Date) }))
        await app.close()
    })

    test('Deve revogar as sessões do usuário desativado', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValueOnce(alvo).mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(buscarSolicitanteOuAlvo(administrador))
        const loginAlvo = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: alvo.email, senha: 'senha123' } })
        const refreshToken = loginAlvo.cookies[0]!.value
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })

        const resposta = await app.inject({ method: 'DELETE', url: `/usuarios/${alvo.id.valor}`, headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(204)

        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(renovacao.statusCode).toBe(401)
        await app.close()
    })

    test('Deve rejeitar acesso ao perfil sem token', async () => {
        const { app, repositorio } = await construirAppTeste()
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil' })
        expect(resposta.statusCode).toBe(401)
        expect(repositorio.buscarPorId).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve impedir que membro altere permissão de usuário', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: `/usuarios/${usuario.id.valor}/permissao`,
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novaPermissao: 'ADMIN' }
        })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve responder com o código do domínio quando a nova permissão não existir', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(buscarSolicitanteOuAlvo(administrador))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: `/usuarios/${alvo.id.valor}/permissao`,
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novaPermissao: 'GERENTE' }
        })
        expect(resposta.statusCode).toBe(400)
        expect(resposta.json()).toMatchObject({ codigo: 'PERMISSAO_USUARIO_INVALIDA' })
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve permitir que o usuário SUPER acesse as rotas administrativas', async () => {
        const { app, repositorio } = await construirAppTeste()
        const superUsuario = usuario.clonar({ permissao: 'SUPER' })
        repositorio.buscarPorEmail.mockResolvedValue(superUsuario)
        repositorio.buscarPorId.mockResolvedValue(superUsuario)
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })

        const resposta = await app.inject({ method: 'GET', url: '/usuarios', headers: { authorization: `Bearer ${login.json().accessToken}` } })

        expect(resposta.statusCode).toBe(200)
        await app.close()
    })

    test('Deve impedir que o usuário SUPER seja rebaixado ou desativado por um administrador', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        const superUsuario = alvo.clonar({ permissao: 'SUPER' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(async (id: string) => (id === administrador.id.valor ? administrador : superUsuario))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }

        const rebaixamento = await app.inject({ method: 'PATCH', url: `/usuarios/${superUsuario.id.valor}/permissao`, headers, payload: { novaPermissao: 'ADMIN' } })
        const desativacao = await app.inject({ method: 'DELETE', url: `/usuarios/${superUsuario.id.valor}`, headers })

        for (const resposta of [rebaixamento, desativacao]) {
            expect(resposta.statusCode).toBe(422)
            expect(resposta.json()).toMatchObject({ codigo: 'SUPER_PROTEGIDO' })
        }
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })

    test.each([
        { permissao: 'ADMIN' },
        { permissao: 'SUPER' }
    ])('Deve responder 422 OPERACAO_NA_PROPRIA_CONTA quando o $permissao tentar alterar a própria permissão ou desativar a própria conta', async ({ permissao }) => {
        const { app, repositorio, sessoes } = await construirAppTeste()
        const solicitante = usuario.clonar({ permissao })
        repositorio.buscarPorEmail.mockResolvedValue(solicitante)
        repositorio.buscarPorId.mockResolvedValue(solicitante)
        const revogarTodas = vi.spyOn(sessoes, 'revogarTodasDoUsuario')
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }

        const alteracao = await app.inject({ method: 'PATCH', url: `/usuarios/${solicitante.id.valor}/permissao`, headers, payload: { novaPermissao: 'MEMBRO' } })
        const desativacao = await app.inject({ method: 'DELETE', url: `/usuarios/${solicitante.id.valor}`, headers })

        for (const resposta of [alteracao, desativacao]) {
            expect(resposta.statusCode).toBe(422)
            expect(resposta.json()).toMatchObject({ codigo: 'OPERACAO_NA_PROPRIA_CONTA' })
        }
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        expect(revogarTodas).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve impedir que a permissão SUPER seja atribuída pela API', async () => {
        const { app, repositorio } = await construirAppTeste()
        const administrador = usuario.clonar({ permissao: 'ADMIN' })
        repositorio.buscarPorEmail.mockResolvedValue(administrador)
        repositorio.buscarPorId.mockImplementation(buscarSolicitanteOuAlvo(administrador))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const headers = { authorization: `Bearer ${login.json().accessToken}` }

        const alteracao = await app.inject({ method: 'PATCH', url: `/usuarios/${alvo.id.valor}/permissao`, headers, payload: { novaPermissao: 'SUPER' } })
        repositorio.buscarPorEmail.mockResolvedValue(null)
        const cadastro = await app.inject({
            method: 'POST',
            url: '/usuarios',
            headers,
            payload: { nomeCompleto: 'Joana Souza', email: 'joana@example.com', senha: 'senha123', permissao: 'SUPER' }
        })

        for (const resposta of [alteracao, cadastro]) {
            expect(resposta.statusCode).toBe(422)
            expect(resposta.json()).toMatchObject({ codigo: 'PERMISSAO_NAO_ATRIBUIVEL' })
        }
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        expect(repositorio.salvar).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve negar alteração de permissão após revogação de administrador', async () => {
        const { app, repositorio } = await construirAppTeste()
        repositorio.buscarPorEmail.mockResolvedValue(usuario.clonar({ permissao: 'ADMIN' }))
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({
            method: 'PATCH',
            url: `/usuarios/${usuario.id.valor}/permissao`,
            headers: { authorization: `Bearer ${login.json().accessToken}` },
            payload: { novaPermissao: 'ADMIN' }
        })
        expect(resposta.statusCode).toBe(403)
        expect(repositorio.atualizar).not.toHaveBeenCalled()
        await app.close()
    })
})
