// Cliente de Supabase para el servidor (Server Components y Route Handlers)
// Usa el cliente básico de Supabase para operaciones del servidor

import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Variables de entorno de Supabase no configuradas')
}

/**
 * Crea un cliente de Supabase para usar en el servidor
 * Si hay SERVICE_ROLE_KEY disponible, la usa para operaciones administrativas
 * De lo contrario, usa la clave anónima
 */
export async function createClient() {
  const key = supabaseServiceKey || supabaseAnonKey
  
  if (!supabaseServiceKey) {
    console.warn('⚠️ SUPABASE_SERVICE_ROLE_KEY no está configurada, usando anon key (puede causar problemas con RLS)');
  } else {
    console.log('✅ Usando SERVICE_ROLE_KEY para operaciones administrativas');
  }
  
  return createSupabaseClient(supabaseUrl!, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    },
    db: {
      schema: 'public'
    }
  })
}

