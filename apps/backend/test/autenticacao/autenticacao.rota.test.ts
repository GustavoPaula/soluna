import { describe, expect, test } from 'vitest'
import { construirAppTeste, usuarioTeste as usuario } from '@/test/construir-app-teste'
import { LIMITE_LOGIN_POR_EMAIL, LIMITE_LOGIN_POR_IP } from '@/autenticacao/autenticacao.rota'

describe('Rotas de autenticação', () => {
    test('Deve autenticar credenciais válidas e retornar token e cookie sem expor a senha', async () => {
        const { app } = await construirAppTeste()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        expect(resposta.statusCode).toBe(200)
        expect(resposta.json()).toEqual({ accessToken: expect.any(String) })
        expect(resposta.cookies[0]).toMatchObject({ name: 'refreshToken', httpOnly: true, sameSite: 'Strict' })
        await app.close()
    })

    test('Deve marcar o cookie de renovação como secure só quando configurado para produção', async () => {
        for (const cookieSeguro of [true, false]) {
            const { app } = await construirAppTeste({ cookieSeguro })
            const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
            expect(resposta.cookies[0]?.secure ?? false).toBe(cookieSeguro)
            await app.close()
        }
    })

    test('Deve emitir o access token com a validade configurada', async () => {
        const { app } = await construirAppTeste({ acessoTokenSegundos: 120 })
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const conteudo = JSON.parse(Buffer.from(resposta.json().accessToken.split('.')[1], 'base64url').toString())
        expect(conteudo.exp - conteudo.iat).toBe(120)
        await app.close()
    })

    test('Deve responder 429 após exceder o limite de tentativas de login para o mesmo e-mail', async () => {
        const { app, hashSenha } = await construirAppTeste()
        hashSenha.comparar.mockResolvedValue(false)
        const tentar = (email: string) => app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email, senha: 'errada123' } })

        for (let tentativa = 1; tentativa <= LIMITE_LOGIN_POR_EMAIL; tentativa++) {
            expect((await tentar(usuario.email)).statusCode).toBe(401)
        }
        const bloqueada = await tentar(` ${usuario.email.toUpperCase()} `)
        expect(bloqueada.statusCode).toBe(429)
        expect(bloqueada.json()).toEqual({ codigo: 'MUITAS_TENTATIVAS', mensagem: expect.any(String) })
        expect(Number(bloqueada.headers['retry-after'])).toBeGreaterThan(0)
        expect(hashSenha.comparar).toHaveBeenCalledTimes(LIMITE_LOGIN_POR_EMAIL)

        expect((await tentar('outra@example.com')).statusCode).toBe(401)
        await app.close()
    })

    test('Deve responder 429 após exceder o limite de tentativas de login do mesmo IP com e-mails diferentes', async () => {
        const { app, hashSenha } = await construirAppTeste()
        hashSenha.comparar.mockResolvedValue(false)
        const tentar = (indice: number) => app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: `pessoa${indice}@example.com`, senha: 'errada123' } })

        for (let indice = 1; indice <= LIMITE_LOGIN_POR_IP; indice++) {
            expect((await tentar(indice)).statusCode).toBe(401)
        }
        expect((await tentar(LIMITE_LOGIN_POR_IP + 1)).statusCode).toBe(429)

        const outroIp = await app.inject({ method: 'POST', url: '/autenticacao/login', remoteAddress: '10.0.0.2', payload: { email: usuario.email, senha: 'errada123' } })
        expect(outroIp.statusCode).toBe(401)
        await app.close()
    })

    test('Deve usar o IP do X-Forwarded-For no limite de login só quando houver proxy confiável', async () => {
        const tentar = (app: Awaited<ReturnType<typeof construirAppTeste>>['app'], ipCliente: string) =>
            app.inject({ method: 'POST', url: '/autenticacao/login', headers: { 'x-forwarded-for': ipCliente }, payload: { email: usuario.email, senha: 'errada123' } })

        for (const [proxiesConfiaveis, statusSextaTentativa] of [[0, 429], [1, 401]] as const) {
            const { app, hashSenha } = await construirAppTeste({ proxiesConfiaveis })
            hashSenha.comparar.mockResolvedValue(false)
            for (let tentativa = 1; tentativa <= LIMITE_LOGIN_POR_EMAIL; tentativa++) {
                expect((await tentar(app, `203.0.113.${tentativa}`)).statusCode).toBe(401)
            }
            expect((await tentar(app, '203.0.113.99')).statusCode).toBe(statusSextaTentativa)
            await app.close()
        }
    })

    test('Deve rejeitar credenciais incorretas sem emitir tokens', async () => {
        const { app, hashSenha } = await construirAppTeste()
        hashSenha.comparar.mockResolvedValue(false)
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'incorreta' } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.cookies).toHaveLength(0)
        await app.close()
    })

    test('Deve rejeitar login com campos de tipo inválido ou ausentes', async () => {
        const { app, repositorio } = await construirAppTeste()
        for (const payload of [{ email: 123, senha: 'senha123' }, { email: usuario.email }]) {
            const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload })
            expect(resposta.statusCode).toBe(400)
            expect(resposta.json()).toMatchObject({ codigo: 'DADOS_INVALIDOS' })
        }
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar campos extras no corpo do login', async () => {
        const { app, repositorio } = await construirAppTeste()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123', lembrar: true } })
        expect(resposta.statusCode).toBe(400)
        expect(resposta.json()).toMatchObject({ codigo: 'DADOS_INVALIDOS' })
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve responder com o código do domínio quando o e-mail do login tiver formato inválido', async () => {
        const { app, repositorio } = await construirAppTeste()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: 'inválido', senha: 'senha123' } })
        expect(resposta.statusCode).toBe(400)
        expect(resposta.json()).toMatchObject({ codigo: 'EMAIL_INVALIDO' })
        expect(repositorio.buscarPorEmail).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve renovar o token com a permissão atual do usuário', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ permissao: 'SUPERVISOR' }))
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(resposta.statusCode).toBe(200)
        const conteudoToken = JSON.parse(Buffer.from(resposta.json().accessToken.split('.')[1], 'base64url').toString())
        expect(conteudoToken.permissao).toBe('SUPERVISOR')
        expect(repositorio.buscarPorId).toHaveBeenCalledWith(usuario.id.valor)
        expect(resposta.cookies[0]?.name).toBe('refreshToken')
        await app.close()
    })

    test('Deve rejeitar refresh token inválido', async () => {
        const { app, repositorio } = await construirAppTeste()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: 'inválido' } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.json()).toMatchObject({ codigo: 'TOKEN_INVALIDO' })
        expect(repositorio.buscarPorId).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar com SESSAO_INVALIDA a renovação de usuário desativado ou inexistente', async () => {
        const { app, repositorio } = await construirAppTeste()
        for (const usuarioNoBanco of [usuario.clonar({ deletadoEm: new Date() }), null]) {
            repositorio.buscarPorId.mockResolvedValue(usuario)
            const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
            repositorio.buscarPorId.mockResolvedValue(usuarioNoBanco)
            const resposta = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: login.cookies[0]!.value } })
            expect(resposta.statusCode).toBe(401)
            expect(resposta.json()).toMatchObject({ codigo: 'SESSAO_INVALIDA' })
            expect(resposta.cookies).toHaveLength(0)
        }
        await app.close()
    })

    test('Deve autenticar e renovar o acesso com o cookie emitido pelo servidor', async () => {
        const { app } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        expect(login.statusCode).toBe(200)
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(perfil.statusCode).toBe(200)
        expect(perfil.json()).toEqual(usuario.paraJSON())
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: login.cookies[0]!.value } })
        expect(renovacao.statusCode).toBe(200)
        expect(renovacao.json().accessToken).toEqual(expect.any(String))
        await app.close()
    })

    test('Deve revogar acesso e renovação da sessão ao realizar logout', async () => {
        const { app } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const logout = await app.inject({ method: 'POST', url: '/autenticacao/logout', cookies: { refreshToken } })
        expect(logout.statusCode).toBe(204)
        expect(logout.cookies[0]).toMatchObject({ name: 'refreshToken', value: '', path: '/' })
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(perfil.statusCode).toBe(401)
        expect(perfil.json()).toMatchObject({ codigo: 'SESSAO_INVALIDA' })
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(renovacao.statusCode).toBe(401)
        expect(renovacao.json()).toMatchObject({ codigo: 'SESSAO_INVALIDA' })
        await app.close()
    })

    test('Deve manter outra sessão ativa após o logout', async () => {
        const { app } = await construirAppTeste()
        const payload = { email: usuario.email, senha: 'senha123' }
        const primeiro = await app.inject({ method: 'POST', url: '/autenticacao/login', payload })
        const segundo = await app.inject({ method: 'POST', url: '/autenticacao/login', payload })
        await app.inject({ method: 'POST', url: '/autenticacao/logout', cookies: { refreshToken: primeiro.cookies[0]!.value } })
        const perfil = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${segundo.json().accessToken}` } })
        expect(perfil.statusCode).toBe(200)
        await app.close()
    })

    test('Deve rejeitar o refresh token anterior após a rotação', async () => {
        const { app } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(renovacao.statusCode).toBe(200)
        const repeticao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })
        expect(repeticao.statusCode).toBe(401)
        expect(repeticao.json()).toMatchObject({ codigo: 'SESSAO_INVALIDA' })
        const seguinte = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: renovacao.cookies[0]!.value } })
        expect(seguinte.statusCode).toBe(200)
        await app.close()
    })

    test('Deve aceitar somente uma renovação concorrente para o mesmo refresh token', async () => {
        const { app } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const respostas = await Promise.all(Array.from({ length: 2 }, () => app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })))
        expect(respostas.map((resposta) => resposta.statusCode).sort()).toEqual([200, 401])
        await app.close()
    })

    test('Deve responder 204 e limpar o cookie no logout com refresh token já rotacionado', async () => {
        const { app } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const refreshToken = login.cookies[0]!.value
        const renovacao = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken } })

        const logout = await app.inject({ method: 'POST', url: '/autenticacao/logout', cookies: { refreshToken } })

        expect(logout.statusCode).toBe(204)
        expect(logout.cookies[0]).toMatchObject({ name: 'refreshToken', value: '' })
        // O token antigo não identifica mais a sessão, então quem tem o token atual continua conectado.
        const seguinte = await app.inject({ method: 'POST', url: '/autenticacao/renovar', cookies: { refreshToken: renovacao.cookies[0]!.value } })
        expect(seguinte.statusCode).toBe(200)
        await app.close()
    })

    test('Deve permitir logout sem cookie', async () => {
        const { app } = await construirAppTeste()
        const resposta = await app.inject({ method: 'POST', url: '/autenticacao/logout' })
        expect(resposta.statusCode).toBe(204)
        await app.close()
    })

    test('Deve rejeitar token de renovação em uma rota de acesso', async () => {
        const { app } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.cookies[0]!.value}` } })
        expect(resposta.statusCode).toBe(401)
        expect(resposta.json()).toMatchObject({ codigo: 'TOKEN_INVALIDO' })
        await app.close()
    })

    test('Deve responder TOKEN_INVALIDO para access token malformado ou com conteúdo inesperado', async () => {
        const { app, repositorio } = await construirAppTeste()
        await app.ready()
        const tokenSemUuid = app.jwt.access.sign({ sub: 'nao-e-uuid', sid: 'nao-e-uuid', permissao: 'MEMBRO' })

        for (const token of ['malformado', tokenSemUuid]) {
            const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${token}` } })
            expect(resposta.statusCode).toBe(401)
            expect(resposta.json()).toMatchObject({ codigo: 'TOKEN_INVALIDO' })
        }
        expect(repositorio.buscarPorId).not.toHaveBeenCalled()
        await app.close()
    })

    test('Deve rejeitar token válido quando o usuário tiver sido desativado', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(usuario.clonar({ deletadoEm: new Date() }))
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(401)
        await app.close()
    })

    test('Deve rejeitar token válido quando o usuário não existir mais', async () => {
        const { app, repositorio } = await construirAppTeste()
        const login = await app.inject({ method: 'POST', url: '/autenticacao/login', payload: { email: usuario.email, senha: 'senha123' } })
        repositorio.buscarPorId.mockResolvedValue(null)
        const resposta = await app.inject({ method: 'GET', url: '/usuarios/perfil', headers: { authorization: `Bearer ${login.json().accessToken}` } })
        expect(resposta.statusCode).toBe(401)
        await app.close()
    })

})
