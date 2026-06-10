-- Remove deprecated Google Drive / OAuth columns, tables, and enums.

-- Drop the migration tracking table entirely.
DROP TABLE IF EXISTS "MigrationJob";

-- Drop drive/oauth columns from User. Dropping the columns also drops the
-- unique index on "googleId".
ALTER TABLE "User"
  DROP COLUMN IF EXISTS "googleId",
  DROP COLUMN IF EXISTS "storageBackend",
  DROP COLUMN IF EXISTS "migratedAt";

-- Drop drive idempotency columns from per-entity tables.
ALTER TABLE "Character"
  DROP COLUMN IF EXISTS "driveFileId";

ALTER TABLE "Party"
  DROP COLUMN IF EXISTS "driveFolderId";

ALTER TABLE "CustomMonster"
  DROP COLUMN IF EXISTS "driveFileId";

-- Drop now-unused enum types. These must come after the columns are dropped.
DROP TYPE IF EXISTS "StorageBackend";
DROP TYPE IF EXISTS "AuthProvider";
DROP TYPE IF EXISTS "MigrationStatus";
