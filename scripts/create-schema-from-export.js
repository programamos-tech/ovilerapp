#!/usr/bin/env node

/**
 * Script para crear el schema SQL basándose en el archivo de exportación
 * Analiza los INSERT para inferir la estructura de las tablas
 */

const fs = require('fs');
const path = require('path');

// Analizar el archivo SQL exportado para inferir la estructura
const sqlFile = path.join(__dirname, '..', 'database', 'exports', 'zonat-develop-2025-11-20T15-32-18.sql');
const content = fs.readFileSync(sqlFile, 'utf8');

// Schema basado en los tipos TypeScript y los datos exportados
const schema = `
-- Schema generado para importar datos de zonat develop
-- Fecha: ${new Date().toISOString()}

-- Desactivar constraints temporalmente
SET session_replication_role = replica;

-- Tabla roles
CREATE TABLE IF NOT EXISTS roles (
    name VARCHAR(255),
    permissions JSONB,
    is_system BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    description TEXT,
    id UUID PRIMARY KEY
);

-- Tabla users
CREATE TABLE IF NOT EXISTS users (
    created_at TIMESTAMP WITH TIME ZONE,
    name VARCHAR(255),
    email VARCHAR(255),
    password VARCHAR(255),
    role VARCHAR(100),
    updated_at TIMESTAMP WITH TIME ZONE,
    last_login TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN,
    permissions JSONB,
    id UUID PRIMARY KEY
);

-- Tabla categories
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY,
    name VARCHAR(255),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50)
);

-- Tabla clients (basado en los muchos campos NULL que veo)
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY,
    name VARCHAR(255),
    document VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(255),
    address TEXT,
    city VARCHAR(255),
    state VARCHAR(255),
    country VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    nit VARCHAR(255),
    status VARCHAR(50),
    is_active BOOLEAN,
    credit_limit NUMERIC,
    current_debt NUMERIC,
    type VARCHAR(50),
    document_type VARCHAR(10),
    -- Campos adicionales que pueden ser NULL
    contact_person VARCHAR(255),
    contact_phone VARCHAR(255),
    payment_terms VARCHAR(50),
    credit_days INTEGER,
    rating NUMERIC,
    notes TEXT,
    total_purchased NUMERIC,
    total_orders INTEGER,
    average_delivery_days INTEGER,
    last_purchase_date TIMESTAMP WITH TIME ZONE,
    last_purchase_amount NUMERIC,
    preferred_payment_method VARCHAR(50),
    tax_id VARCHAR(255),
    website VARCHAR(255),
    social_media JSONB,
    tags TEXT[],
    metadata JSONB
);

-- Tabla products
CREATE TABLE IF NOT EXISTS products (
    status VARCHAR(50),
    reference VARCHAR(255),
    brand VARCHAR(255),
    name VARCHAR(255),
    description TEXT,
    id UUID PRIMARY KEY,
    category_id UUID,
    cost NUMERIC,
    price NUMERIC,
    warehouse_stock INTEGER,
    store_stock INTEGER,
    created_at TIMESTAMP WITH TIME ZONE
);

-- Tabla sales
CREATE TABLE IF NOT EXISTS sales (
    id UUID PRIMARY KEY,
    client_id UUID,
    client_name VARCHAR(255),
    total NUMERIC,
    subtotal NUMERIC,
    tax NUMERIC,
    discount NUMERIC,
    discount_type VARCHAR(50),
    status VARCHAR(50),
    payment_method VARCHAR(50),
    invoice_number VARCHAR(255),
    seller_id UUID,
    seller_name VARCHAR(255),
    seller_email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Tabla sale_items
CREATE TABLE IF NOT EXISTS sale_items (
    id UUID PRIMARY KEY,
    sale_id UUID REFERENCES sales(id),
    product_id UUID,
    product_name VARCHAR(255),
    product_reference_code VARCHAR(255),
    quantity INTEGER,
    unit_price NUMERIC,
    discount NUMERIC,
    discount_type VARCHAR(50),
    tax NUMERIC,
    total NUMERIC,
    added_at INTEGER
);

-- Tabla sale_payments
CREATE TABLE IF NOT EXISTS sale_payments (
    id UUID PRIMARY KEY,
    sale_id UUID REFERENCES sales(id),
    payment_type VARCHAR(50),
    amount NUMERIC,
    reference VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Tabla credits
CREATE TABLE IF NOT EXISTS credits (
    id UUID PRIMARY KEY,
    sale_id UUID REFERENCES sales(id),
    client_id UUID,
    client_name VARCHAR(255),
    invoice_number VARCHAR(255),
    total_amount NUMERIC,
    paid_amount NUMERIC,
    pending_amount NUMERIC,
    last_payment_amount NUMERIC,
    last_payment_date TIMESTAMP WITH TIME ZONE,
    last_payment_user VARCHAR(255),
    status VARCHAR(50),
    due_date TIMESTAMP WITH TIME ZONE,
    created_by UUID,
    created_by_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Tabla payment_records
CREATE TABLE IF NOT EXISTS payment_records (
    id UUID PRIMARY KEY,
    credit_id UUID REFERENCES credits(id),
    amount NUMERIC,
    payment_date TIMESTAMP WITH TIME ZONE,
    payment_method VARCHAR(50),
    cash_amount NUMERIC,
    transfer_amount NUMERIC,
    description TEXT,
    user_id UUID,
    user_name VARCHAR(255),
    status VARCHAR(50),
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancelled_by UUID,
    cancelled_by_name VARCHAR(255),
    cancellation_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE
);

-- Tabla warranties
CREATE TABLE IF NOT EXISTS warranties (
    id UUID PRIMARY KEY,
    original_sale_id UUID REFERENCES sales(id),
    client_id UUID,
    client_name VARCHAR(255),
    product_received_id UUID,
    product_received_name VARCHAR(255),
    product_received_serial VARCHAR(255),
    product_delivered_id UUID,
    product_delivered_name VARCHAR(255),
    reason TEXT,
    status VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_by UUID,
    quantity_received INTEGER,
    quantity_delivered INTEGER
);

-- Tabla warranty_products
CREATE TABLE IF NOT EXISTS warranty_products (
    id UUID PRIMARY KEY,
    warranty_id UUID REFERENCES warranties(id),
    product_id UUID,
    serial_number VARCHAR(255),
    condition VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Tabla warranty_status_history
CREATE TABLE IF NOT EXISTS warranty_status_history (
    id UUID PRIMARY KEY,
    warranty_id UUID REFERENCES warranties(id),
    previous_status VARCHAR(50),
    new_status VARCHAR(50),
    notes TEXT,
    changed_by UUID,
    changed_at TIMESTAMP WITH TIME ZONE
);

-- Tabla payments (alias de credits)
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY,
    sale_id UUID REFERENCES sales(id),
    client_id UUID,
    client_name VARCHAR(255),
    invoice_number VARCHAR(255),
    total_amount NUMERIC,
    paid_amount NUMERIC,
    pending_amount NUMERIC,
    last_payment_amount NUMERIC,
    last_payment_date TIMESTAMP WITH TIME ZONE,
    last_payment_user VARCHAR(255),
    status VARCHAR(50),
    due_date TIMESTAMP WITH TIME ZONE,
    created_by UUID,
    created_by_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Tabla logs
CREATE TABLE IF NOT EXISTS logs (
    id UUID PRIMARY KEY,
    user_id UUID,
    action VARCHAR(100),
    module VARCHAR(100),
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE
);

-- Tabla company_config
CREATE TABLE IF NOT EXISTS company_config (
    id UUID PRIMARY KEY,
    name VARCHAR(255),
    nit VARCHAR(255),
    address TEXT,
    phone VARCHAR(255),
    email VARCHAR(255),
    logo VARCHAR(255),
    dian_resolution VARCHAR(255),
    numbering_range VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Reactivar constraints
SET session_replication_role = DEFAULT;
`;

const outputFile = path.join(__dirname, '..', 'database', 'exports', 'schema.sql');
fs.writeFileSync(outputFile, schema, 'utf8');

console.log('✅ Schema SQL generado:', outputFile);
console.log('📊 Tamaño:', (fs.statSync(outputFile).size / 1024).toFixed(2), 'KB');

