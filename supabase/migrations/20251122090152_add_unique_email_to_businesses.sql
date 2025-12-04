-- ============================================
-- AGREGAR RESTRICCIÓN UNIQUE A CONTACT_EMAIL
-- ============================================

-- Crear índice único para contact_email (ignorando NULLs)
-- Esto permite múltiples NULLs pero solo un email único por valor
CREATE UNIQUE INDEX IF NOT EXISTS idx_businesses_contact_email_unique 
ON businesses(contact_email) 
WHERE contact_email IS NOT NULL;

-- Comentario descriptivo
COMMENT ON INDEX idx_businesses_contact_email_unique IS 'Garantiza que cada email de contacto sea único entre todos los negocios';


