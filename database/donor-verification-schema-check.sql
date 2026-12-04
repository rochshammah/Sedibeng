-- Sedibeng donor ID verification: read-only schema preflight.
-- Run this against the same PostgreSQL/Neon database used by the live API.
--
-- Donor ID uploads reuse verification_documents and existing verification
-- enums from the earlier teacher-verification schema. This feature requires
-- no new tables, columns, enum values, or data updates. This query only checks
-- that the existing schema pieces are present; it does not change anything.
--
-- READY means the database can support the donor verification routes.
-- MISSING means stop and compare the database with lib/db/migrations before
-- applying any migration. Do not paste application files or identity data here.

WITH required_tables(table_name) AS (
  VALUES
    ('verification_records'),
    ('verification_documents'),
    ('audit_logs')
),
required_columns(table_name, column_name) AS (
  VALUES
    ('verification_records', 'id'),
    ('verification_records', 'user_id'),
    ('verification_records', 'type'),
    ('verification_records', 'stage'),
    ('verification_records', 'status'),
    ('verification_records', 'applicant_note'),
    ('verification_records', 'document_object_key'),
    ('verification_records', 'private_review_notes'),
    ('verification_records', 'reviewer_feedback'),
    ('verification_records', 'reviewed_by'),
    ('verification_records', 'reviewed_at'),
    ('verification_records', 'submitted_at'),
    ('verification_records', 'created_at'),
    ('verification_records', 'updated_at'),
    ('verification_documents', 'id'),
    ('verification_documents', 'user_id'),
    ('verification_documents', 'record_id'),
    ('verification_documents', 'stage'),
    ('verification_documents', 'document_type'),
    ('verification_documents', 'original_filename'),
    ('verification_documents', 'content_type'),
    ('verification_documents', 'size_bytes'),
    ('verification_documents', 'sha256'),
    ('verification_documents', 'object_key'),
    ('verification_documents', 'created_at'),
    ('audit_logs', 'actor_user_id'),
    ('audit_logs', 'action'),
    ('audit_logs', 'target_type'),
    ('audit_logs', 'target_id'),
    ('audit_logs', 'metadata'),
    ('audit_logs', 'created_at')
),
required_enum_values(enum_name, enum_value) AS (
  VALUES
    ('verification_type', 'DONOR'),
    ('verification_stage', 'IDENTITY'),
    ('verification_status', 'PENDING'),
    ('verification_status', 'VERIFIED'),
    ('verification_status', 'REJECTED'),
    ('verification_document_type', 'NATIONAL_ID'),
    ('verification_document_type', 'PASSPORT'),
    ('verification_document_type', 'DRIVING_LICENCE')
),
required_indexes(index_name) AS (
  VALUES
    ('verification_documents_record_idx'),
    ('verification_documents_user_stage_idx'),
    ('verification_documents_object_key_unique')
),
checks(requirement, ready) AS (
  SELECT
    format('table public.%I', table_name),
    to_regclass(format('public.%I', table_name)) IS NOT NULL
  FROM required_tables

  UNION ALL

  SELECT
    format('column public.%I.%I', expected.table_name, expected.column_name),
    EXISTS (
      SELECT 1
      FROM information_schema.columns actual
      WHERE actual.table_schema = 'public'
        AND actual.table_name = expected.table_name
        AND actual.column_name = expected.column_name
    )
  FROM required_columns expected

  UNION ALL

  SELECT
    format('enum value public.%I=%L', expected.enum_name, expected.enum_value),
    EXISTS (
      SELECT 1
      FROM pg_type enum_type
      JOIN pg_namespace schema_name ON schema_name.oid = enum_type.typnamespace
      JOIN pg_enum enum_value ON enum_value.enumtypid = enum_type.oid
      WHERE schema_name.nspname = 'public'
        AND enum_type.typname = expected.enum_name
        AND enum_value.enumlabel = expected.enum_value
    )
  FROM required_enum_values expected

  UNION ALL

  SELECT
    format('index public.%I', index_name),
    to_regclass(format('public.%I', index_name)) IS NOT NULL
  FROM required_indexes
)
SELECT
  CASE
    WHEN count(*) FILTER (WHERE NOT ready) = 0
      THEN 'READY: donor ID verification schema is present; no SQL migration is needed.'
    ELSE 'MISSING: required schema objects are absent; stop before live testing.'
  END AS result,
  count(*) FILTER (WHERE NOT ready) AS missing_count,
  COALESCE(
    string_agg(requirement, E'\n' ORDER BY requirement) FILTER (WHERE NOT ready),
    'None'
  ) AS missing_requirements
FROM checks;
