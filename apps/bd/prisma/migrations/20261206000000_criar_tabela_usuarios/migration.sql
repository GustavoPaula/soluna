-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PermissaoUsuario" AS ENUM ('ADMIN', 'MEMBRO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "nome_completo" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "permissao" "PermissaoUsuario" NOT NULL DEFAULT 'MEMBRO',
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3),
    "deletado_em" TIMESTAMP(3),

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- Criar o administrador inicial
INSERT INTO "usuarios" ("id", "nome_completo", "email", "senha_hash", "permissao")
VALUES (
    gen_random_uuid()::text,
    'administrador sistema',
    'admin@admin.com',
    '$2b$10$er5WacYHTBsrIRYvEQ3.oeP6OfyDwF0BwT0YOzf4.oSl3TMT7nChC',
    'ADMIN'
);
