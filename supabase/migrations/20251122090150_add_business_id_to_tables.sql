-- ============================================
-- AGREGAR BUSINESS_ID A TODAS LAS TABLAS
-- ============================================

-- Agregar columna business_id a usuarios
ALTER TABLE users ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a roles
ALTER TABLE roles ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a categorías
ALTER TABLE categories ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a clientes
ALTER TABLE clients ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a productos
ALTER TABLE products ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a ventas
ALTER TABLE sales ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a items de venta
ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a pagos de venta
ALTER TABLE sale_payments ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a créditos
ALTER TABLE credits ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a registros de pago
ALTER TABLE payment_records ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a pagos
ALTER TABLE payments ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a garantías
ALTER TABLE warranties ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a productos de garantía
ALTER TABLE warranty_products ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a historial de estado de garantías
ALTER TABLE warranty_status_history ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a logs
ALTER TABLE logs ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Agregar columna business_id a configuración de empresa
ALTER TABLE company_config ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Si existen las tablas de proveedores y órdenes de compra
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;
ALTER TABLE purchase_order_items ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;
ALTER TABLE supplier_payments ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Si existen las tablas de caja
ALTER TABLE cash_box ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;
ALTER TABLE cash_movements ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

-- Crear índices para mejorar performance de queries filtradas por business_id
CREATE INDEX IF NOT EXISTS idx_users_business ON users(business_id);
CREATE INDEX IF NOT EXISTS idx_roles_business ON roles(business_id);
CREATE INDEX IF NOT EXISTS idx_categories_business ON categories(business_id);
CREATE INDEX IF NOT EXISTS idx_clients_business ON clients(business_id);
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);
CREATE INDEX IF NOT EXISTS idx_sales_business ON sales(business_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_business ON sale_items(business_id);
CREATE INDEX IF NOT EXISTS idx_sale_payments_business ON sale_payments(business_id);
CREATE INDEX IF NOT EXISTS idx_credits_business ON credits(business_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_business ON payment_records(business_id);
CREATE INDEX IF NOT EXISTS idx_payments_business ON payments(business_id);
CREATE INDEX IF NOT EXISTS idx_warranties_business ON warranties(business_id);
CREATE INDEX IF NOT EXISTS idx_warranty_products_business ON warranty_products(business_id);
CREATE INDEX IF NOT EXISTS idx_warranty_status_history_business ON warranty_status_history(business_id);
CREATE INDEX IF NOT EXISTS idx_logs_business ON logs(business_id);
CREATE INDEX IF NOT EXISTS idx_company_config_business ON company_config(business_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_business ON suppliers(business_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_business ON purchase_orders(business_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_business ON purchase_order_items(business_id);
CREATE INDEX IF NOT EXISTS idx_supplier_payments_business ON supplier_payments(business_id);
CREATE INDEX IF NOT EXISTS idx_cash_box_business ON cash_box(business_id);
CREATE INDEX IF NOT EXISTS idx_cash_movements_business ON cash_movements(business_id);

COMMENT ON COLUMN users.business_id IS 'ID del negocio al que pertenece el usuario';
COMMENT ON COLUMN products.business_id IS 'ID del negocio al que pertenecen los productos';
COMMENT ON COLUMN sales.business_id IS 'ID del negocio al que pertenecen las ventas';
