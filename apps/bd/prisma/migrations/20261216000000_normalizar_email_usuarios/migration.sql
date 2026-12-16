-- Interrompe a migração se houver e-mails que colidem ao ignorar maiúsculas e espaços.
-- Resolva os duplicados manualmente antes de aplicar novamente.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "usuarios"
        GROUP BY lower(trim("email"))
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Existem e-mails duplicados quando comparados sem diferenciar maiúsculas. Resolva os duplicados antes de aplicar esta migração.';
    END IF;
END $$;

-- Normaliza os e-mails existentes para o formato usado pelo domínio.
UPDATE "usuarios"
SET "email" = lower(trim("email"))
WHERE "email" <> lower(trim("email"));
