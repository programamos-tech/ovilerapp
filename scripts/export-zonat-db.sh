#!/bin/bash

# Script para exportar la base de datos de zonat desde Supabase develop
# Uso: ./scripts/export-zonat-db.sh

set -e

echo "🚀 Exportando base de datos de zonat desde Supabase develop..."

# Verificar que las variables de entorno estén configuradas
if [ -z "$ZONAT_SUPABASE_URL" ] || [ -z "$ZONAT_SUPABASE_DB_PASSWORD" ]; then
    echo "❌ Error: Variables de entorno no configuradas"
    echo ""
    echo "Por favor, configura las siguientes variables:"
    echo "  export ZONAT_SUPABASE_URL='https://tu-proyecto.supabase.co'"
    echo "  export ZONAT_SUPABASE_DB_PASSWORD='tu-password-de-db'"
    echo ""
    echo "O crea un archivo .env.zonat con:"
    echo "  ZONAT_SUPABASE_URL=https://tu-proyecto.supabase.co"
    echo "  ZONAT_SUPABASE_DB_PASSWORD=tu-password-de-db"
    echo ""
    echo "Luego ejecuta: source .env.zonat && ./scripts/export-zonat-db.sh"
    exit 1
fi

# Extraer el host y puerto de la URL de Supabase
# Formato: postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
DB_HOST=$(echo $ZONAT_SUPABASE_URL | sed -E 's|https?://||' | sed -E 's|\.supabase\.co.*||')
DB_HOST="db.${DB_HOST}.supabase.co"
DB_PORT=5432
DB_NAME="postgres"
DB_USER="postgres"

OUTPUT_DIR="./database/exports"
OUTPUT_FILE="${OUTPUT_DIR}/zonat-develop-$(date +%Y%m%d-%H%M%S).sql"

# Crear directorio de exportaciones si no existe
mkdir -p "$OUTPUT_DIR"

echo "📦 Exportando esquema y datos..."
echo "   Host: $DB_HOST"
echo "   Database: $DB_NAME"
echo "   Output: $OUTPUT_FILE"

# Exportar esquema y datos
PGPASSWORD="$ZONAT_SUPABASE_DB_PASSWORD" pg_dump \
    -h "$DB_HOST" \
    -p "$DB_PORT" \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    --schema=public \
    --no-owner \
    --no-privileges \
    --clean \
    --if-exists \
    > "$OUTPUT_FILE"

if [ $? -eq 0 ]; then
    echo "✅ Exportación completada exitosamente!"
    echo "   Archivo: $OUTPUT_FILE"
    echo ""
    echo "📊 Tamaño del archivo: $(du -h "$OUTPUT_FILE" | cut -f1)"
    echo ""
    echo "🔄 Próximo paso: Importar en Supabase local con:"
    echo "   psql -h localhost -p 54322 -U postgres -d postgres < $OUTPUT_FILE"
else
    echo "❌ Error al exportar la base de datos"
    exit 1
fi


