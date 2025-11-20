-- Migración: Sistema de pagos a proveedores y gestión de caja
-- Fecha: 2025-11-20

-- Tabla de caja (cash_box)
-- Almacena el saldo actual de la caja y movimientos
CREATE TABLE IF NOT EXISTS cash_box (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'Caja Principal',
    current_balance NUMERIC(15, 2) NOT NULL DEFAULT 0,
    initial_balance NUMERIC(15, 2) NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'open', -- open, closed
    opened_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    opened_by UUID,
    closed_by UUID,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de movimientos de caja (cash_movements)
-- Registra todos los movimientos de entrada y salida de dinero
CREATE TABLE IF NOT EXISTS cash_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cash_box_id UUID REFERENCES cash_box(id),
    type VARCHAR(50) NOT NULL, -- income, expense, transfer_in, transfer_out
    amount NUMERIC(15, 2) NOT NULL,
    description TEXT NOT NULL,
    reference_type VARCHAR(50), -- purchase_order_payment, sale, adjustment, etc.
    reference_id UUID, -- ID de la orden de compra, venta, etc.
    payment_method VARCHAR(50) NOT NULL, -- cash, transfer, check, credit_card
    user_id UUID,
    user_name VARCHAR(255),
    notes TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'completed', -- completed, cancelled
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancelled_by UUID,
    cancelled_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de pagos a proveedores (supplier_payments)
-- Registra los pagos realizados a proveedores por órdenes de compra
CREATE TABLE IF NOT EXISTS supplier_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_order_id UUID REFERENCES purchase_orders(id),
    supplier_id UUID REFERENCES suppliers(id),
    amount NUMERIC(15, 2) NOT NULL,
    payment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    payment_method VARCHAR(50) NOT NULL, -- cash, transfer, check, credit_card
    reference_number VARCHAR(255), -- Número de cheque, transferencia, etc.
    description TEXT,
    cash_movement_id UUID REFERENCES cash_movements(id),
    user_id UUID,
    user_name VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'completed', -- completed, cancelled
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancelled_by UUID,
    cancelled_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agregar campos de pago a purchase_orders
ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(15, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS pending_amount NUMERIC(15, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending'; -- pending, partial, paid

-- Índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_supplier_payments_purchase_order ON supplier_payments(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_supplier_payments_supplier ON supplier_payments(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_payments_date ON supplier_payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_cash_movements_cash_box ON cash_movements(cash_box_id);
CREATE INDEX IF NOT EXISTS idx_cash_movements_type ON cash_movements(type);
CREATE INDEX IF NOT EXISTS idx_cash_movements_reference ON cash_movements(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_payment_status ON purchase_orders(payment_status);

-- Función para actualizar el monto pendiente de una orden de compra
CREATE OR REPLACE FUNCTION update_purchase_order_payment_status()
RETURNS TRIGGER AS $$
DECLARE
    order_total NUMERIC;
    total_paid NUMERIC;
    new_pending NUMERIC;
    new_status VARCHAR(50);
BEGIN
    -- Obtener el total de la orden
    SELECT total INTO order_total
    FROM purchase_orders
    WHERE id = NEW.purchase_order_id;
    
    -- Calcular el total pagado (sumar todos los pagos completados)
    SELECT COALESCE(SUM(amount), 0) INTO total_paid
    FROM supplier_payments
    WHERE purchase_order_id = NEW.purchase_order_id
    AND status = 'completed';
    
    -- Calcular el monto pendiente
    new_pending := order_total - total_paid;
    
    -- Determinar el estado del pago
    IF total_paid = 0 THEN
        new_status := 'pending';
    ELSIF total_paid >= order_total THEN
        new_status := 'paid';
    ELSE
        new_status := 'partial';
    END IF;
    
    -- Actualizar la orden de compra
    UPDATE purchase_orders
    SET 
        paid_amount = total_paid,
        pending_amount = new_pending,
        payment_status = new_status,
        updated_at = NOW()
    WHERE id = NEW.purchase_order_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar automáticamente el estado de pago cuando se crea/actualiza un pago
CREATE TRIGGER trigger_update_purchase_order_payment_status
AFTER INSERT OR UPDATE ON supplier_payments
FOR EACH ROW
WHEN (NEW.status = 'completed')
EXECUTE FUNCTION update_purchase_order_payment_status();

-- Función para actualizar el saldo de la caja cuando se registra un movimiento
CREATE OR REPLACE FUNCTION update_cash_box_balance()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'completed' THEN
        IF NEW.type = 'income' OR NEW.type = 'transfer_in' THEN
            -- Entrada de dinero: aumentar saldo
            UPDATE cash_box
            SET 
                current_balance = current_balance + NEW.amount,
                updated_at = NOW()
            WHERE id = NEW.cash_box_id;
        ELSIF NEW.type = 'expense' OR NEW.type = 'transfer_out' THEN
            -- Salida de dinero: disminuir saldo
            UPDATE cash_box
            SET 
                current_balance = current_balance - NEW.amount,
                updated_at = NOW()
            WHERE id = NEW.cash_box_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar automáticamente el saldo de la caja
CREATE TRIGGER trigger_update_cash_box_balance
AFTER INSERT OR UPDATE ON cash_movements
FOR EACH ROW
WHEN (NEW.status = 'completed')
EXECUTE FUNCTION update_cash_box_balance();

-- Crear una caja principal por defecto si no existe
INSERT INTO cash_box (id, name, current_balance, initial_balance, status, opened_at)
SELECT 
    gen_random_uuid(),
    'Caja Principal',
    0,
    0,
    'open',
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM cash_box WHERE name = 'Caja Principal');

