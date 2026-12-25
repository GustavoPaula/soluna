-- SUPER passa a ser ADMIN e ADMIN passa a ser SUPERVISOR. Os usuários existentes acompanham a renomeação.
-- A ordem importa: ADMIN precisa ficar livre antes de SUPER assumir o nome.
ALTER TYPE "PermissaoUsuario" RENAME VALUE 'ADMIN' TO 'SUPERVISOR';
ALTER TYPE "PermissaoUsuario" RENAME VALUE 'SUPER' TO 'ADMIN';

-- As condições do índice e do CHECK já acompanham o enum; só os nomes precisam mudar.
ALTER INDEX "usuarios_permissao_super_key" RENAME TO "usuarios_permissao_admin_key";
ALTER TABLE "usuarios" RENAME CONSTRAINT "usuarios_super_ativo_check" TO "usuarios_admin_ativo_check";
