-- Adiciona a permissão SUPER. Fica em uma migração separada porque o PostgreSQL
-- não permite usar um valor novo de enum na mesma transação em que ele foi criado.
ALTER TYPE "PermissaoUsuario" ADD VALUE 'SUPER';
