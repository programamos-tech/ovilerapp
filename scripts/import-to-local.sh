#!/bin/bash

# Script para importar la DB exportada en Supabase local
# Uso: ./scripts/import-to-local.sh [archivo.sql]

set -e

if [ -z "$1" ]; then
    echo "❌ Error: Debes especificar el archivo SQL a importar"
    echo ""
    echo "Uso: ./scripts/import-to-local.sh [archivo.sql]"
    echo ""
    echo "Ejemplo:"
    echo "  ./scripts/import-to-local.sh ./database/exports/zonat-develop-20241120.sql"
    exit 1
fi

SQL_FILE="$1"

if [ ! -f "$SQL_FILE" ]; then
    echo "❌ Error: El archivo $SQL_FILE no existe"
    exit 1
fi

echo "🚀 Importando base de datos en Supabase local..."
echo "   Archivo: $SQL_FILE"

# Obtener la contraseña de Supabase local desde la configuración
# Por defecto es 'postgres' pero puede variar
LOCAL_DB_PASSWORD="${SUPABASE_LOCAL_DB_PASSWORD:-postgres}"
LOCAL_DB_HOST="localhost"
LOCAL_DB_PORT="54322"
LOCAL_DB_NAME="postgres"
LOCAL_DB_USER="postgres"

echo "   Host: $LOCAL_DB_HOST:$LOCAL_DB_PORT"
echo "   Database: $LOCAL_DB_NAME"

# Verificar que Supabase local esté corriendo
if ! pg_isready -h "$LOCAL_DB_HOST" -p "$LOCAL_DB_PORT" -U "$LOCAL_DB_USER" > /dev/null 2>&1; then
    echo "❌ Error: Supabase local no está corriendo"
    echo ""
    echo "Por favor, inicia Supabase local primero:"
    echo "   cd /Users/andrewjruss/Documents/programamos.st/ovilerapp"
    echo "   supabase start"
    exit 1
fi

echo ""
echo "📦 Importando esquema y datos..."
echo "   Esto puede tardar varios minutos..."

PGPASSWORD="$LOCAL_DB_PASSWORD" psql \
    -h "$LOCAL_DB_HOST" \
    -p "$LOCAL_DB_PORT" \
    -U "$LOCAL_DB_USER" \
    -d "$LOCAL_DB_NAME" \
    -f "$SQL_FILE"

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Importación completada exitosamente!"
    echo ""
    echo "🔍 Verifica la importación en Supabase Studio:"
    echo "   http://localhost:54323"
else
    echo ""
    echo "❌ Error al importar la base de datos"
    exit 1
fi


