-- O administrador criado na migração inicial passa a ser o usuário SUPER.
UPDATE "usuarios"
SET "permissao" = 'SUPER'
WHERE "email" = 'admin@admin.com';

-- Garante que exista no máximo um usuário SUPER.
CREATE UNIQUE INDEX "usuarios_permissao_super_key" ON "usuarios"("permissao") WHERE "permissao" = 'SUPER';

-- Garante que o usuário SUPER nunca fique desativado.
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_super_ativo_check" CHECK ("permissao" <> 'SUPER' OR "deletado_em" IS NULL);
