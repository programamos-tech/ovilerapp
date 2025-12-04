#!/bin/bash

# Script alternativo para exportar usando psql directamente
set -e

DB_HOST="db.bbkihtgpuzyywhmkwtgc.supabase.co"
DB_PORT="5432"
DB_NAME="postgres"
DB_USER="postgres"
DB_PASSWORD='$Ol1v3r2023'

OUTPUT_FILE="./database/exports/zonat-develop-$(date +%Y%m%d-%H%M%S).sql"

echo "🚀 Exportando base de datos usando psql..."
echo "   Host: $DB_HOST"
echo "   Database: $DB_NAME"

# Crear directorio si no existe
mkdir -p ./database/exports

# Exportar usando psql con COPY
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" <<EOF > "$OUTPUT_FILE" 2>&1
-- Exportación de esquema y datos de zonat develop
-- Fecha: $(date)

-- Desactivar triggers temporalmente
SET session_replication_role = replica;

-- Exportar esquema
\echo '-- ============================================'
\echo '-- ESQUEMA DE BASE DE DATOS'
\echo '-- ============================================'
\echo ''

-- Obtener todas las tablas
SELECT 'CREATE TABLE IF NOT EXISTS ' || schemaname || '.' || tablename || ' (' ||
    string_agg(
        column_name || ' ' || 
        CASE 
            WHEN data_type = 'character varying' THEN 'VARCHAR(' || character_maximum_length || ')'
            WHEN data_type = 'character' THEN 'CHAR(' || character_maximum_length || ')'
            WHEN data_type = 'numeric' THEN 'NUMERIC(' || numeric_precision || ',' || numeric_scale || ')'
            ELSE UPPER(data_type)
        END ||
        CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
        CASE WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default ELSE '' END,
        ', '
    ) || ');'
FROM information_schema.columns
WHERE table_schema = 'public'
GROUP BY schemaname, tablename
ORDER BY tablename;

\echo ''
\echo '-- ============================================'
\echo '-- DATOS'
\echo '-- ============================================'
\echo ''

-- Listar todas las tablas para exportar datos
\dt public.*

-- Reactivar triggers
SET session_replication_role = DEFAULT;
EOF

echo "✅ Exportación completada: $OUTPUT_FILE"
echo "📊 Tamaño: $(du -h "$OUTPUT_FILE" | cut -f1)"


