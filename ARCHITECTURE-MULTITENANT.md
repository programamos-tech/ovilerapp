# 🏢 Arquitectura Multi-Tenant de Oviler

## Estado Actual

### ✅ Lo que está bien:
1. **23 tablas tienen `business_id`** para diferenciar negocios:
   - users, products, sales, clients, categories
   - credits, payments, warranties, logs
   - suppliers, purchase_orders, cash_box, etc.

2. **Foreign keys configuradas**: `business_id` referencia a `businesses(id)` con `ON DELETE CASCADE`

3. **Índices creados**: Hay índices en `business_id` para mejorar performance

4. **Filtrado manual**: Algunos queries filtran por `business_id` (especialmente en APIs del super-admin)

### ❌ Problemas identificados:

1. **`business_id` es NULLABLE**: Las columnas permiten NULL, lo que puede causar:
   - Datos sin negocio asociado
   - Problemas de seguridad
   - Inconsistencias en los datos

2. **NO hay RLS (Row Level Security)**: 
   - No hay políticas automáticas que filtren por `business_id`
   - Dependemos completamente del código de la aplicación
   - Riesgo de que un usuario vea datos de otro negocio

3. **Login no filtra por `business_id`**: 
   - El login actual busca usuarios solo por email
   - Si dos negocios tienen usuarios con el mismo email, podría haber conflictos
   - No valida que el usuario pertenezca al negocio correcto

4. **Filtrado inconsistente**: 
   - Algunos servicios filtran por `business_id`, otros no
   - No hay garantía de que todos los queries filtren correctamente

## 🔧 Soluciones Recomendadas

### 1. Hacer `business_id` NOT NULL en tablas críticas

```sql
-- Migración para hacer business_id obligatorio
ALTER TABLE users ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE products ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE sales ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE clients ALTER COLUMN business_id SET NOT NULL;
-- etc...
```

### 2. Configurar RLS (Row Level Security)

```sql
-- Habilitar RLS en tablas críticas
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- Crear políticas que filtren por business_id del usuario autenticado
CREATE POLICY "Users can only see their business data"
  ON users FOR SELECT
  USING (business_id = current_setting('app.current_business_id')::uuid);
```

### 3. Mejorar el login para validar `business_id`

El login debería:
- Validar que el usuario pertenezca a un negocio activo
- Asegurar que el negocio tenga suscripción activa
- Guardar el `business_id` en la sesión

### 4. Middleware para inyectar `business_id` en queries

Crear un middleware que automáticamente agregue `.eq('business_id', user.business_id)` a todos los queries.

## 📊 Estructura Actual

```
businesses (negocios/clientes de Oviler)
  ├── business_subscriptions (suscripciones)
  └── [todos los datos del negocio]
      ├── users (usuarios del negocio)
      ├── products (productos)
      ├── sales (ventas)
      ├── clients (clientes)
      └── ... (23 tablas en total)
```

## 🚨 Riesgos Actuales

1. **Seguridad**: Sin RLS, un bug en el código podría exponer datos entre negocios
2. **Integridad**: `business_id` nullable permite datos huérfanos
3. **Escalabilidad**: Filtrado manual es propenso a errores

## ✅ Próximos Pasos

1. Crear migración para hacer `business_id` NOT NULL
2. Implementar RLS básico
3. Mejorar validación en login
4. Crear utilidades para filtrado automático
5. Agregar tests de aislamiento multi-tenant


