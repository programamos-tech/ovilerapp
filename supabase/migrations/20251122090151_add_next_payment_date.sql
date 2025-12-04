-- ============================================
-- AGREGAR FECHA DE PRÓXIMO PAGO DE MANTENIMIENTO
-- ============================================

-- Agregar columna next_payment_date a business_subscriptions
ALTER TABLE business_subscriptions 
ADD COLUMN IF NOT EXISTS next_payment_date TIMESTAMPTZ;

-- Crear índice para búsquedas eficientes por fecha de pago
CREATE INDEX IF NOT EXISTS idx_business_subscriptions_next_payment 
ON business_subscriptions(next_payment_date) 
WHERE next_payment_date IS NOT NULL;

-- Comentario descriptivo
COMMENT ON COLUMN business_subscriptions.next_payment_date IS 'Fecha del próximo pago de mantenimiento mensual';


