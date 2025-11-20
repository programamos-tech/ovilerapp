#!/bin/bash

# Script que espera a Docker y luego ejecuta la configuración
set -e

echo "🔍 Esperando a que Docker Desktop esté listo..."
echo "   (Si Docker Desktop no está abierto, ábrelo manualmente desde Aplicaciones)"

# Esperar hasta 2 minutos para que Docker esté listo
MAX_WAIT=120
ELAPSED=0

while [ $ELAPSED -lt $MAX_WAIT ]; do
    if docker info > /dev/null 2>&1; then
        echo "✅ Docker está listo!"
        echo ""
        break
    fi
    sleep 2
    ELAPSED=$((ELAPSED + 2))
    if [ $((ELAPSED % 10)) -eq 0 ]; then
        echo "   ⏳ Esperando... (${ELAPSED}s/${MAX_WAIT}s)"
    fi
done

if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker no está disponible después de ${MAX_WAIT} segundos"
    echo "   Por favor inicia Docker Desktop manualmente y ejecuta:"
    echo "   ./scripts/setup-local-db.sh"
    exit 1
fi

# Ejecutar el script de configuración
echo "🚀 Ejecutando configuración de Supabase..."
./scripts/setup-local-db.sh

