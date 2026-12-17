# Soluna API no Bruno

1. Inicie o backend com `npm run dev:backend` na raiz do projeto.
2. No Bruno, abra esta pasta como coleção e selecione o ambiente **Local**. A URL padrão é `http://localhost:3333`; ajuste `baseUrl` no ambiente se necessário.
3. Execute **Autenticacao / Login** e informe as credenciais de um usuário existente. O access token fica em uma variável de execução, e o Bruno mantém o cookie usado na renovação e no logout.
4. Execute **Usuarios / Consultar perfil** ou outra rota. **Renovar** atualiza o access token; **Logout** o remove.

As rotas de cadastro, alteração de permissão e desativação exigem usuário administrador. Os corpos enviados são exemplos: revise os dados antes de executar uma operação de alteração ou exclusão. O cadastro de usuário inicial não está disponível sem autenticação administrativa.

A listagem de usuários também exige administrador. Para avançar, execute **Listar usuários** e, se houver próxima página, ative o parâmetro `cursor` na aba **Params** e envie novamente. Para reiniciar pela primeira página, desative esse parâmetro.

Não salve senhas ou tokens na coleção versionada. A solicitação de login pede as credenciais na execução.
