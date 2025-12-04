# 🚀 Configuración de Base de Datos Local - Ovilerapp

## ✅ Estado Actual

- ✅ **DB Exportada**: `database/exports/zonat-develop-2025-11-20T15-32-18.sql` (385 KB)
  - 16 tablas exportadas
  - 1,529 registros totales
  - Datos completos de zonat develop

## 📋 Próximos Pasos

### 1. Iniciar Docker Desktop
   - Abre Docker Desktop manualmente
   - Espera a que esté completamente iniciado

### 2. Ejecutar Script de Configuración
   ```bash
   cd /Users/andrewjruss/Documents/programamos.st/ovilerapp
   ./scripts/setup-local-db.sh
   ```

   Este script:
   - ✅ Inicia Supabase local
   - ✅ Importa la DB exportada
   - ✅ Configura variables de entorno (.env.local)
   - ✅ Prepara todo para desarrollo

### 3. Verificar Configuración
   ```bash
   # Ver estado de Supabase local
   supabase status
   
   # Verificar variables de entorno
   cat .env.local
   ```

### 4. Iniciar la Aplicación
   ```bash
   npm run dev
   ```

   La app estará disponible en: http://localhost:3000
   Supabase Studio: http://localhost:54323

## 📊 Datos Exportados

- **roles**: 1 registro
- **users**: 5 registros  
- **categories**: 1 registro
- **clients**: 8 registros
- **products**: 1,000 registros
- **sales**: 49 registros
- **sale_items**: 63 registros
- **sale_payments**: 12 registros
- **credits**: 13 registros
- **payment_records**: 21 registros
- **warranties**: 22 registros
- **warranty_products**: 22 registros
- **warranty_status_history**: 22 registros
- **payments**: 36 registros
- **logs**: 255 registros

## 🔧 Scripts Disponibles

- `scripts/export-db.js` - Exporta DB de zonat develop
- `scripts/setup-local-db.sh` - Configura Supabase local completo
- `scripts/import-to-local.sh` - Importa SQL específico

## ⚠️ Notas Importantes

- **zonat** sigue apuntando a su DB de Supabase (sin cambios)
- **ovilerapp** usará DB local independiente
- Los cambios en ovilerapp NO afectarán a zonat
- Cuando estés listo, puedes exportar la DB local y subirla a Supabase de oviler


