-- AlterTable
ALTER TABLE "Package" ADD COLUMN "codePrefix" TEXT;

-- Backfill codePrefix for standard commencement package slugs if unset
UPDATE "Package"
SET "codePrefix" = CASE "slug"
  WHEN 'single-package-1' THEN 'SP1'
  WHEN 'single-package-2' THEN 'SP2'
  WHEN 'group-package-1' THEN 'GP1'
  WHEN 'group-package-2' THEN 'GP2'
  ELSE "codePrefix"
END
WHERE "codePrefix" IS NULL
  AND "slug" IN ('single-package-1', 'single-package-2', 'group-package-1', 'group-package-2');
