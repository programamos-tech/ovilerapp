#!/bin/bash

# Script completo para configurar Supabase local e importar DB
set -e

echo "🚀 Configurando Supabase local para ovilerapp..."

# 1. Verificar Docker
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker no está corriendo. Por favor inicia Docker Desktop y ejecuta este script de nuevo."
    exit 1
fi

echo "✅ Docker está corriendo"

# 2. Iniciar Supabase local
echo ""
echo "📦 Iniciando Supabase local..."
cd /Users/andrewjruss/Documents/programamos.st/ovilerapp
supabase start

# 3. Obtener las credenciales de Supabase local
echo ""
echo "🔑 Obteniendo credenciales de Supabase local..."
SUPABASE_STATUS=$(supabase status --output json 2>/dev/null || supabase status)

# Extraer valores (método simple)
API_URL=$(echo "$SUPABASE_STATUS" | grep "API URL" | awk '{print $3}' || echo "http://127.0.0.1:54321")
DB_URL=$(echo "$SUPABASE_STATUS" | grep "DB URL" | awk '{print $3}' || echo "postgresql://postgres:postgres@127.0.0.1:54322/postgres")
ANON_KEY=$(echo "$SUPABASE_STATUS" | grep "anon key" | awk '{print $3}' || echo "")
SERVICE_KEY=$(echo "$SUPABASE_STATUS" | grep "service_role key" | awk '{print $3}' || echo "")

# Si no se obtuvieron con grep, usar valores por defecto
if [ -z "$ANON_KEY" ]; then
    echo "⚠️  No se pudieron obtener las keys automáticamente"
    echo "   Ejecuta: supabase status"
    echo "   Y copia manualmente los valores a .env.local"
    ANON_KEY="[obtener de supabase status]"
    SERVICE_KEY="[obtener de supabase status]"
fi

# 4. Encontrar el archivo SQL más reciente
SQL_FILE=$(ls -t database/exports/zonat-develop-*.sql 2>/dev/null | head -1)

if [ -z "$SQL_FILE" ]; then
    echo "❌ No se encontró archivo SQL exportado"
    echo "   Ejecuta primero: node scripts/export-db.js"
    exit 1
fi

echo ""
echo "📦 Archivo SQL encontrado: $SQL_FILE"

# 5. Importar la DB
echo ""
echo "📥 Importando base de datos..."
PGPASSWORD="postgres" psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f "$SQL_FILE" 2>&1 | grep -v "NOTICE" | grep -v "does not exist" || true

echo ""
echo "✅ Base de datos importada!"

# 6. Crear archivo .env.local
echo ""
echo "⚙️  Configurando variables de entorno..."

cat > .env.local << EOF
# Supabase Local - Ovilerapp
NEXT_PUBLIC_SUPABASE_URL=$API_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_KEY
EOF

echo "✅ Archivo .env.local creado"
echo ""
echo "📋 Variables configuradas:"
echo "   NEXT_PUBLIC_SUPABASE_URL=$API_URL"
echo "   NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY"
echo "   SUPABASE_SERVICE_ROLE_KEY=$SERVICE_KEY"
echo ""
echo "🎉 Configuración completada!"
echo ""
echo "Próximos pasos:"
echo "   1. Verifica las keys ejecutando: supabase status"
echo "   2. Si las keys no son correctas, edita .env.local manualmente"
echo "   3. Inicia la app: npm run dev"
echo "   4. Abre Supabase Studio: http://localhost:54323"


