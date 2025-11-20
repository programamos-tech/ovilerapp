#!/bin/bash

# Script para obtener el schema real desde la base de datos remota
set -e

DB_HOST="db.bbkihtgpuzyywhmkwtgc.supabase.co"
DB_PORT="5432"
DB_NAME="postgres"
DB_USER="postgres"
DB_PASSWORD='$Ol1v3r2023'

OUTPUT_FILE="./database/exports/schema-real.sql"

echo "📦 Obteniendo schema real desde la base de datos remota..."

# Obtener schema de cada tabla
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<EOF > "$OUTPUT_FILE" 2>&1
-- Schema real exportado desde zonat develop
-- Fecha: $(date)

SET session_replication_role = replica;

-- Obtener CREATE TABLE para cada tabla
\o /tmp/schema_temp.sql

SELECT 'CREATE TABLE IF NOT EXISTS ' || schemaname || '.' || tablename || ' (' || E'\n' ||
    string_agg(
        '    ' || column_name || ' ' || 
        CASE 
            WHEN data_type = 'character varying' THEN 'VARCHAR(' || COALESCE(character_maximum_length::text, '255') || ')'
            WHEN data_type = 'character' THEN 'CHAR(' || COALESCE(character_maximum_length::text, '1') || ')'
            WHEN data_type = 'numeric' THEN 'NUMERIC(' || numeric_precision || ',' || numeric_scale || ')'
            WHEN data_type = 'timestamp with time zone' THEN 'TIMESTAMP WITH TIME ZONE'
            WHEN data_type = 'timestamp without time zone' THEN 'TIMESTAMP'
            WHEN data_type = 'double precision' THEN 'DOUBLE PRECISION'
            WHEN data_type = 'real' THEN 'REAL'
            WHEN data_type = 'smallint' THEN 'SMALLINT'
            WHEN data_type = 'bigint' THEN 'BIGINT'
            WHEN data_type = 'integer' THEN 'INTEGER'
            WHEN data_type = 'boolean' THEN 'BOOLEAN'
            WHEN data_type = 'text' THEN 'TEXT'
            WHEN data_type = 'jsonb' THEN 'JSONB'
            WHEN data_type = 'json' THEN 'JSON'
            WHEN data_type = 'uuid' THEN 'UUID'
            WHEN data_type = 'date' THEN 'DATE'
            WHEN data_type = 'time' THEN 'TIME'
            WHEN data_type = 'inet' THEN 'INET'
            WHEN data_type = 'ARRAY' THEN udt_name || '[]'
            ELSE UPPER(data_type)
        END ||
        CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
        CASE WHEN column_default IS NOT NULL AND column_default NOT LIKE 'nextval%' THEN ' DEFAULT ' || column_default ELSE '' END,
        ',' || E'\n'
        ORDER BY ordinal_position
    ) || E'\n);'
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('roles', 'users', 'categories', 'clients', 'products', 'sales', 'sale_items', 'sale_payments', 'credits', 'payment_records', 'warranties', 'warranty_products', 'warranty_status_history', 'payments', 'logs', 'company_config')
GROUP BY schemaname, tablename
ORDER BY tablename;

\o

-- Leer y mostrar el resultado
\i /tmp/schema_temp.sql

SET session_replication_role = DEFAULT;
EOF

echo "✅ Schema exportado a: $OUTPUT_FILE"

