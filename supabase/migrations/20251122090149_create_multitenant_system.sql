-- ============================================
-- SISTEMA MULTI-TENANT OVILER
-- ============================================

-- Tabla de planes de suscripción
CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  price_cop DECIMAL(10, 2) NOT NULL,
  max_products INTEGER NOT NULL,
  max_users INTEGER NOT NULL,
  features JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de negocios (clientes de Oviler)
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  slug VARCHAR(200) UNIQUE NOT NULL,
  logo_url TEXT,
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  address TEXT,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de suscripciones de negocios
CREATE TABLE IF NOT EXISTS business_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'suspended', 'trial')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  auto_renew BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de super administradores
CREATE TABLE IF NOT EXISTS super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insertar planes por defecto
INSERT INTO subscription_plans (name, display_name, price_cop, max_products, max_users, features) VALUES
('basic', 'Plan Básico', 299000, 1000, 3, '["Acceso a nuevas mejoras", "Funcionalidades básicas", "Soporte por email"]'::jsonb),
('professional', 'Plan Profesional', 499000, 2000, 5, '["Acceso a nuevas mejoras", "Funcionalidades avanzadas", "Soporte prioritario", "Reportes avanzados"]'::jsonb),
('enterprise', 'Plan Empresarial', 799000, 5000, 10, '["Acceso a nuevas mejoras", "Funcionalidades completas", "Soporte 24/7", "Reportes personalizados", "API access"]'::jsonb);

-- Crear índices
CREATE INDEX idx_businesses_slug ON businesses(slug);
CREATE INDEX idx_businesses_status ON businesses(status);
CREATE INDEX idx_business_subscriptions_business ON business_subscriptions(business_id);
CREATE INDEX idx_business_subscriptions_status ON business_subscriptions(status);
CREATE INDEX idx_super_admins_email ON super_admins(email);

-- Crear un super admin por defecto (contraseña: admin123)
INSERT INTO super_admins (name, email, password, is_active) VALUES
('Super Admin', 'admin@oviler.com', 'admin123', TRUE);

COMMENT ON TABLE businesses IS 'Negocios/clientes que usan la plataforma Oviler';
COMMENT ON TABLE subscription_plans IS 'Planes de suscripción disponibles';
COMMENT ON TABLE business_subscriptions IS 'Suscripciones activas de cada negocio';
COMMENT ON TABLE super_admins IS 'Administradores del sistema Oviler';
